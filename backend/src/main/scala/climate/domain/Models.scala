package climate.domain

import zio.json.*
import sttp.tapir.Schema

// ---------------------------------------------------------------------------
// Raw climate data (30-year normals from Meteostat)
// ---------------------------------------------------------------------------

final case class MeteostatData(
  month: Int,
  @jsonField("tavg") avgTemp: Double,
  @jsonField("tmax") avgHighTemp: Double,
  @jsonField("prcp") totalRainfall: Double,
  @jsonField("rhum") humidity: Option[Double],
  @jsonField("wspd") windSpeed: Option[Double],
  @jsonField("tsun") sunshineMinutes: Option[Double]
)

object MeteostatData:
  given Schema[MeteostatData]    = Schema.derived[MeteostatData]
  given JsonCodec[MeteostatData] = DeriveJsonCodec.gen[MeteostatData]

// ---------------------------------------------------------------------------
// City + root envelope
// ---------------------------------------------------------------------------

final case class CityClimate(
  name: String,
  station: String,
  monthlyData: List[MeteostatData]
)

object CityClimate:
  given Schema[CityClimate]    = Schema.derived[CityClimate]
  given JsonCodec[CityClimate] = DeriveJsonCodec.gen[CityClimate]

final case class ClimateRoot(
  cities: List[CityClimate]
)

object ClimateRoot:
  given JsonCodec[ClimateRoot] = DeriveJsonCodec.gen[ClimateRoot]

// ---------------------------------------------------------------------------
// Domain error ADT
// ---------------------------------------------------------------------------

sealed trait AppError:
  def message: String

object AppError:

  final case class CityNotFound(city: String) extends AppError:
    val message = s"City not found: '$city'"

  final case class ExternalApiError(detail: String) extends AppError:
    val message = s"External API error: $detail"

  final case class DatabaseError(detail: String) extends AppError:
    val message = s"Database error: $detail"

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------

final case class HealthStatus(status: String, db: String)

object HealthStatus:
  given JsonCodec[HealthStatus] = DeriveJsonCodec.gen[HealthStatus]
  given Schema[HealthStatus]    = Schema.derived[HealthStatus]

// ---------------------------------------------------------------------------
// Service-level response models
// ---------------------------------------------------------------------------

final case class MonthlyComfort(
  monthName: String,
  score: Int,
  isPrime: Boolean
)

object MonthlyComfort:
  given JsonCodec[MonthlyComfort] = DeriveJsonCodec.gen[MonthlyComfort]
  given Schema[MonthlyComfort]    = Schema.derived[MonthlyComfort]

final case class SeasonalRecommendation(
  cityName: String,
  bestMonth: String,
  bestSeason: String,
  fullYearTrend: List[MonthlyComfort]
)

object SeasonalRecommendation:
  given JsonCodec[SeasonalRecommendation] = DeriveJsonCodec.gen[SeasonalRecommendation]
  given Schema[SeasonalRecommendation]    = Schema.derived[SeasonalRecommendation]

final case class CitiesResponse(cities: List[String])

object CitiesResponse:
  given JsonCodec[CitiesResponse] = DeriveJsonCodec.gen[CitiesResponse]
  given Schema[CitiesResponse]    = Schema.derived[CitiesResponse]
