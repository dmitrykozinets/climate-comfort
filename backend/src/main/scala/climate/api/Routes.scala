package climate.api

import zio.*
import sttp.tapir.server.http4s.ztapir.ZHttp4sServerInterpreter
import sttp.tapir.swagger.bundle.SwaggerInterpreter
import sttp.model.StatusCode
import org.http4s.HttpRoutes
import sttp.tapir.ztapir.*
import climate.domain.{AppError, ComfortService}

object Routes:

  type AppTask[A] = RIO[ComfortService, A]

  private def toErrorResponse(e: AppError): (StatusCode, ErrorResponse) = e match
    case _: AppError.CityNotFound     => (StatusCode.NotFound, ErrorResponse(e.message))
    case _: AppError.ExternalApiError => (StatusCode.BadGateway, ErrorResponse(e.message))
    case _: AppError.DatabaseError    => (StatusCode.InternalServerError, ErrorResponse(e.message))

  private val citiesRoute =
    Endpoints.citiesEndpoint
      .zServerLogic[ComfortService] { _ =>
        ZIO
          .serviceWithZIO[ComfortService](_.listCities)
          .mapError(toErrorResponse)
      }

  private val recommendationRoute =
    Endpoints.recommendationEndpoint
      .zServerLogic[ComfortService] { city =>
        ZIO
          .serviceWithZIO[ComfortService](_.getRecommendation(city))
          .mapError(toErrorResponse)
      }

  private val cityClimateRoute =
    Endpoints.cityClimateEndpoint
      .zServerLogic[ComfortService] { city =>
        ZIO
          .serviceWithZIO[ComfortService](_.getCityClimate(city))
          .mapError(toErrorResponse)
      }

  private val healthRoute =
    Endpoints.healthEndpoint
      .zServerLogic[ComfortService] { _ =>
        ZIO.serviceWithZIO[ComfortService](_.healthCheck)
      }

  private val apiRoutes = List(citiesRoute, recommendationRoute, cityClimateRoute, healthRoute)

  val allRoutes: HttpRoutes[AppTask] =
    ZHttp4sServerInterpreter().from(apiRoutes).toRoutes

  val swaggerRoutes: HttpRoutes[AppTask] =
    ZHttp4sServerInterpreter()
      .from(
        SwaggerInterpreter().fromEndpoints[AppTask](
          List(
            Endpoints.citiesEndpoint,
            Endpoints.recommendationEndpoint,
            Endpoints.cityClimateEndpoint,
            Endpoints.healthEndpoint
          ),
          "Climate Comfort API",
          "1.0.0"
        )
      )
      .toRoutes
