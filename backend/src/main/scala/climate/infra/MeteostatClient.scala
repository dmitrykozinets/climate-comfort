package climate.infra

import zio.*
import zio.json.*
import sttp.client3.*
import sttp.client3.ziojson.*
import climate.domain.{AppError, CityClimate, MeteostatData}

// ---------------------------------------------------------------------------
// Service trait
// ---------------------------------------------------------------------------

trait MeteostatClient:
  def fetchClimate(cityName: String): IO[AppError, CityClimate]

// ---------------------------------------------------------------------------
// Internal API response models
// ---------------------------------------------------------------------------

private final case class NominatimResult(lat: String, lon: String, display_name: String)
private object NominatimResult:
  given JsonCodec[NominatimResult] = DeriveJsonCodec.gen[NominatimResult]

private final case class NearbyStation(id: String)
private object NearbyStation:
  given JsonCodec[NearbyStation] = DeriveJsonCodec.gen[NearbyStation]

private final case class NearbyResponse(data: List[NearbyStation])
private object NearbyResponse:
  given JsonCodec[NearbyResponse] = DeriveJsonCodec.gen[NearbyResponse]

private final case class MeteostatNormalsResponse(data: List[MeteostatData])
private object MeteostatNormalsResponse:
  given JsonCodec[MeteostatNormalsResponse] = DeriveJsonCodec.gen[MeteostatNormalsResponse]

// ---------------------------------------------------------------------------
// Live implementation
// ---------------------------------------------------------------------------

final case class MeteostatClientLive(
  backend: SttpBackend[Task, Any],
  geocodeSemaphore: Semaphore,
  apiSemaphore: Semaphore
) extends MeteostatClient:

  private val RapidApiKey  = sys.env.getOrElse("RAPIDAPI_KEY", "0d4ae0d82dmsh5bf0fce0a2a1c60p11d6d2jsnc8380e7bea83")
  private val RapidApiHost = "meteostat.p.rapidapi.com"
  private val NormalsStart = "1991"
  private val NormalsEnd   = "2020"

  private val retrySchedule: Schedule[Any, Throwable, Any] = (Schedule.recurs(3) && Schedule.exponential(1500.millis)).jittered

  override def fetchClimate(cityName: String): IO[AppError, CityClimate] =
    (for
      _                      <- ZIO.logInfo(s"Fetching climate data for '$cityName' from external APIs …")
      result                 <- geocode(cityName)
      (lat, lon, displayName) = result
      properName              = displayName.split(",").head.trim
      stationIds             <- findNearbyStations(lat, lon, cityName)
      stationResult          <- fetchNormalsFromStations(stationIds, cityName)
      (stationId, normals)    = stationResult
      _                      <- ZIO.logInfo(s"Successfully fetched climate data for '$properName' (station $stationId)")
    yield CityClimate(name = properName, station = stationId, monthlyData = normals))
      .mapError(e => AppError.ExternalApiError(e.getMessage))

  // ---- Step A: Geocode city name → lat/lon via Nominatim -----------------
  private def geocode(city: String): Task[(Double, Double, String)] =
    geocodeSemaphore.withPermit {
      val request = basicRequest
        .get(uri"https://nominatim.openstreetmap.org/search?q=$city&format=json&limit=1")
        .header("User-Agent", "ClimateComfortAPI/1.0")
        .response(asJson[List[NominatimResult]])

      backend.send(request)
        .timeoutFail(new RuntimeException(s"Geocoding request timed out for '$city'"))(10.seconds)
        .retry(retrySchedule)
        .flatMap { response =>
          response.body match
            case Right(result :: _) =>
              ZIO.attempt((result.lat.toDouble, result.lon.toDouble, result.display_name))
                .mapError(_ => new RuntimeException(s"Invalid coordinates for '$city'"))
            case Right(Nil)         =>
              ZIO.fail(new RuntimeException(s"Could not geocode city '$city' — no results from Nominatim"))
            case Left(err)          =>
              ZIO.fail(new RuntimeException(s"Nominatim geocoding failed for '$city': $err"))
        }
    }

  // ---- Step B: Find nearby stations via Meteostat /stations/nearby --------
  private def findNearbyStations(lat: Double, lon: Double, cityName: String): Task[List[String]] =
    val request = basicRequest
      .get(uri"https://$RapidApiHost/stations/nearby?lat=$lat&lon=$lon&limit=5")
      .header("X-RapidAPI-Key", RapidApiKey)
      .header("X-RapidAPI-Host", RapidApiHost)
      .response(asJson[NearbyResponse])

    apiSemaphore.withPermit {
      ZIO.sleep(1.second) *>
        backend.send(request)
          .timeoutFail(new RuntimeException(s"Station lookup timed out for '$cityName'"))(10.seconds)
          .retry(retrySchedule)
    }.flatMap { response =>
      response.body match
        case Right(r) if r.data.nonEmpty => ZIO.succeed(r.data.map(_.id))
        case Right(_)                    =>
          ZIO.fail(new RuntimeException(s"No weather station found near '$cityName' (lat=$lat, lon=$lon)"))
        case Left(err)                   =>
          ZIO.fail(new RuntimeException(s"Station lookup failed for '$cityName': $err"))
    }

  // ---- Step C: Fetch 30-year normals, trying stations until one works ----
  private def fetchNormalsFromStations(
    stationIds: List[String],
    cityName: String
  ): Task[(String, List[MeteostatData])] =
    ZIO.foreach(stationIds) { stationId =>
      fetchNormals(stationId, cityName).map(data => Some((stationId, data))).catchAll(_ => ZIO.succeed(None))
    }.flatMap { results =>
      results.flatten.headOption match
        case Some(result) => ZIO.succeed(result)
        case None         =>
          ZIO.fail(new RuntimeException(
            s"No climate normals found for '$cityName' — tried stations: ${stationIds.mkString(", ")}"
          ))
    }

  private def fetchNormals(stationId: String, cityName: String): Task[List[MeteostatData]] =
    val request = basicRequest
      .get(uri"https://$RapidApiHost/stations/normals?station=$stationId&start=$NormalsStart&end=$NormalsEnd")
      .header("X-RapidAPI-Key", RapidApiKey)
      .header("X-RapidAPI-Host", RapidApiHost)
      .response(asJson[MeteostatNormalsResponse])

    apiSemaphore.withPermit {
      ZIO.sleep(1.second) *>
        backend.send(request)
          .timeoutFail(new RuntimeException(s"Normals fetch timed out for '$cityName'"))(10.seconds)
          .retry(retrySchedule)
    }.flatMap { response =>
      response.body match
        case Right(r) if r.data.nonEmpty => ZIO.succeed(r.data)
        case Right(_)                    =>
          ZIO.fail(new RuntimeException(s"No climate normals found for '$cityName' (station $stationId)"))
        case Left(err)                   =>
          ZIO.fail(new RuntimeException(s"Climate normals fetch failed for '$cityName': $err"))
    }

object MeteostatClientLive:
  val layer: ZLayer[SttpBackend[Task, Any], Nothing, MeteostatClient] =
    ZLayer {
      for
        backend      <- ZIO.service[SttpBackend[Task, Any]]
        semaphore    <- Semaphore.make(1)
        apiSemaphore <- Semaphore.make(1)
      yield MeteostatClientLive(backend, semaphore, apiSemaphore)
    }
