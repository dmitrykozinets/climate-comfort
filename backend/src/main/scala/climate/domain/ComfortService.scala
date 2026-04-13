package climate.domain

import zio.*
import climate.infra.{CityRepository, MeteostatClient}

// ---------------------------------------------------------------------------
// Service trait
// ---------------------------------------------------------------------------

trait ComfortService:
  def getRecommendation(city: String): IO[AppError, SeasonalRecommendation]
  def getCityClimate(city: String): IO[AppError, CityClimate]
  def listCities: IO[AppError, CitiesResponse]
  def healthCheck: UIO[HealthStatus]

// ---------------------------------------------------------------------------
// Live implementation
// ---------------------------------------------------------------------------

final case class ComfortServiceLive(repo: CityRepository, weatherClient: MeteostatClient) extends ComfortService:

  override def listCities: IO[AppError, CitiesResponse] =
    repo.listCityNames.map(CitiesResponse(_))

  override def getCityClimate(city: String): IO[AppError, CityClimate] =
    fetchOrLookup(city)

  override def getRecommendation(city: String): IO[AppError, SeasonalRecommendation] =
    fetchOrLookup(city).map(buildRecommendation)

  override def healthCheck: UIO[HealthStatus] =
    repo.checkHealth.map { ok =>
      HealthStatus(
        status = if ok then "ok" else "degraded",
        db = if ok then "ok" else "unreachable"
      )
    }

  private def fetchOrLookup(city: String): IO[AppError, CityClimate] =
    repo
      .findCity(city)
      .someOrElseZIO(
        weatherClient
          .fetchClimate(city)
          .tap(cc => repo.saveCity(cc).ignoreLogged)
      )

  private def buildRecommendation(cc: CityClimate): SeasonalRecommendation =
    val comforts: List[MonthlyComfort] = cc.monthlyData.map { md =>
      val score = ScoringEngine.calculateScore(md)
      MonthlyComfort(
        monthName = ScoringEngine.monthName(md.month),
        score = score,
        isPrime = ScoringEngine.isPrime(score)
      )
    }

    val bestMonth = comforts.maxBy(_.score).monthName

    val nameToMonth = ScoringEngine.MonthNames.map(_.swap)

    val bestSeason =
      ScoringEngine.SeasonMonths
        .map { case (season, months) =>
          val seasonScores = comforts.filter(c => months.contains(nameToMonth.getOrElse(c.monthName, 0)))
          val avg          =
            if seasonScores.isEmpty then 0.0
            else seasonScores.map(_.score).sum.toDouble / seasonScores.size
          (season, avg)
        }
        .maxBy(_._2)
        ._1

    SeasonalRecommendation(
      cityName = cc.name,
      bestMonth = bestMonth,
      bestSeason = bestSeason,
      fullYearTrend = comforts
    )

object ComfortServiceLive:

  val layer: ZLayer[CityRepository & MeteostatClient, Nothing, ComfortService] =
    ZLayer.fromFunction(ComfortServiceLive(_, _))
