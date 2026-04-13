package climate.infra

import zio.*
import zio.interop.catz.*
import doobie.*
import doobie.implicits.*
import cats.syntax.all.*
import climate.domain.{AppError, CityClimate, MeteostatData}

trait CityRepository:
  def listCityNames: IO[AppError, List[String]]
  def findCity(name: String): IO[AppError, Option[CityClimate]]
  def saveCity(city: CityClimate): IO[AppError, Unit]
  def checkHealth: UIO[Boolean]

final case class CityRepositoryLive(xa: Transactor[Task]) extends CityRepository:

  override def listCityNames: IO[AppError, List[String]] =
    sql"SELECT name FROM cities ORDER BY name"
      .query[String]
      .to[List]
      .transact(xa)
      .mapError(e => AppError.DatabaseError(e.getMessage))

  override def findCity(name: String): IO[AppError, Option[CityClimate]] =
    val lowerName = name.toLowerCase
    val query     =
      for
        cityOpt <- sql"SELECT id, name, station FROM cities WHERE LOWER(name) = $lowerName"
                     .query[(Int, String, String)]
                     .option
        result  <- cityOpt match
                     case None                          => doobie.free.connection.pure(None)
                     case Some((id, cityName, station)) =>
                       sql"""SELECT "month", tavg, tmax, prcp, rhum, wspd, tsun
                           FROM monthly_data WHERE city_id = $id ORDER BY "month" """
                         .query[(Int, Double, Double, Double, Option[Double], Option[Double], Option[Double])]
                         .to[List]
                         .map { rows =>
                           val monthlyData = rows.map { case (month, tavg, tmax, prcp, rhum, wspd, tsun) =>
                             MeteostatData(month, tavg, tmax, prcp, rhum, wspd, tsun)
                           }
                           Some(CityClimate(cityName, station, monthlyData))
                         }
      yield result
    query
      .transact(xa)
      .mapError(e => AppError.DatabaseError(e.getMessage))

  override def saveCity(city: CityClimate): IO[AppError, Unit] =
    val insert =
      for
        cityId <- sql"""
                  MERGE INTO cities (name, station) KEY (name) VALUES (${city.name}, ${city.station})
                """.update.withUniqueGeneratedKeys[Int]("id")
        _      <- sql"DELETE FROM monthly_data WHERE city_id = $cityId".update.run
        _      <- city.monthlyData.traverse_ { md =>
                    sql"""
                    INSERT INTO monthly_data (city_id, "month", tavg, tmax, prcp, rhum, wspd, tsun)
                    VALUES ($cityId, ${md.month}, ${md.avgTemp}, ${md.avgHighTemp},
                            ${md.totalRainfall}, ${md.humidity}, ${md.windSpeed}, ${md.sunshineMinutes})
                  """.update.run
                  }
      yield ()
    insert
      .transact(xa)
      .mapError(e => AppError.DatabaseError(e.getMessage))

  override def checkHealth: UIO[Boolean] =
    sql"SELECT 1".query[Int].unique.transact(xa).as(true).catchAll(_ => ZIO.succeed(false))

object CityRepositoryLive:

  val layer: ZLayer[Transactor[Task], Nothing, CityRepository] =
    ZLayer.fromFunction(CityRepositoryLive(_))
