package climate.infra

import zio.*
import zio.json.*
import zio.interop.catz.*
import doobie.*
import doobie.implicits.*
import doobie.h2.*
import cats.syntax.all.*
import java.nio.charset.StandardCharsets
import climate.domain.{ClimateRoot, CityClimate}

object DbInit:

  private val ddl: ConnectionIO[Unit] =
    (sql"""
      CREATE TABLE IF NOT EXISTS cities (
        id      INT AUTO_INCREMENT PRIMARY KEY,
        name    VARCHAR(255) NOT NULL UNIQUE,
        station VARCHAR(50)  NOT NULL
      )
    """.update.run *>
      sql"""
      CREATE TABLE IF NOT EXISTS monthly_data (
        id        INT AUTO_INCREMENT PRIMARY KEY,
        city_id   INT NOT NULL REFERENCES cities(id),
        "month"   INT NOT NULL,
        tavg    DOUBLE NOT NULL,
        tmax    DOUBLE NOT NULL,
        prcp    DOUBLE NOT NULL,
        rhum    DOUBLE,
        wspd    DOUBLE,
        tsun    DOUBLE
      )
    """.update.run).void

  private val isEmpty: ConnectionIO[Boolean] =
    sql"SELECT COUNT(*) FROM cities".query[Int].unique.map(_ == 0)

  private def seed(root: ClimateRoot): ConnectionIO[Unit] =
    root.cities.traverse_ { city =>
      for
        cityId <- sql"""
                    MERGE INTO cities (name, station) KEY (name) VALUES (${city.name}, ${city.station})
                  """.update.withUniqueGeneratedKeys[Int]("id")
        _      <- city.monthlyData.traverse_ { md =>
                    sql"""
                      INSERT INTO monthly_data (city_id, "month", tavg, tmax, prcp, rhum, wspd, tsun)
                      VALUES ($cityId, ${md.month}, ${md.avgTemp}, ${md.avgHighTemp},
                              ${md.totalRainfall}, ${md.humidity}, ${md.windSpeed}, ${md.sunshineMinutes})
                    """.update.run
                  }
      yield ()
    }

  val layer: ZLayer[Any, Throwable, Transactor[Task]] =
    ZLayer.scoped {
      for
        xa    <- H2Transactor
                   .newH2Transactor[Task](
                     url = "jdbc:h2:file:./data/climate;DB_CLOSE_DELAY=-1",
                     user = "sa",
                     pass = "",
                     connectEC = scala.concurrent.ExecutionContext.global
                   )
                   .toScopedZIO
        _     <- ddl.transact(xa)
        empty <- isEmpty.transact(xa)
        _     <- ZIO.when(empty) {
                   for
                     raw  <- ZIO.attempt {
                               val is = getClass.getResourceAsStream("/climate_data.json")
                               if is == null then throw new RuntimeException("climate_data.json not found on classpath")
                               try new String(is.readAllBytes(), StandardCharsets.UTF_8)
                               finally is.close()
                             }
                     root <- ZIO
                               .fromEither(raw.fromJson[ClimateRoot])
                               .mapError(msg => new RuntimeException(s"Failed to parse climate_data.json: $msg"))
                     _    <- seed(root).transact(xa)
                     _    <- ZIO.logInfo(s"Seeded database with ${root.cities.size} cities from climate_data.json")
                   yield ()
                 }
        _     <- ZIO
                   .attempt(org.h2.tools.Server.createWebServer("-webPort", "8082", "-webAllowOthers").start())
                   .tapError(e => ZIO.logWarning(s"H2 console failed to start: ${e.getMessage}"))
                   .ignore
        count <- sql"SELECT COUNT(*) FROM cities".query[Int].unique.transact(xa)
        _     <- ZIO.logInfo(s"H2 initialised with $count cities — console at http://localhost:8082")
      yield xa
    }
