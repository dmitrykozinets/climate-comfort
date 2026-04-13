package climate.api

import sttp.tapir.*
import sttp.tapir.json.zio.*
import sttp.tapir.generic.auto.*
import climate.domain.{CityClimate, CitiesResponse, HealthStatus, SeasonalRecommendation}

object Endpoints:

  val citiesEndpoint: PublicEndpoint[Unit, (sttp.model.StatusCode, ErrorResponse), CitiesResponse, Any] =
    endpoint.get
      .in("api" / "v1" / "cities")
      .out(jsonBody[CitiesResponse])
      .errorOut(statusCode.and(jsonBody[ErrorResponse]))
      .summary("List available cities")
      .description("Returns the names of all cities with climate data.")

  val recommendationEndpoint: PublicEndpoint[String, (sttp.model.StatusCode, ErrorResponse), SeasonalRecommendation, Any] =
    endpoint.get
      .in("api" / "v1" / "recommendation")
      .in(
        query[String]("city")
          .description("City name (case-insensitive)")
          .validate(Validator.minLength(1))
          .validate(Validator.maxLength(100))
      )
      .out(jsonBody[SeasonalRecommendation])
      .errorOut(
        statusCode.and(jsonBody[ErrorResponse])
      )
      .summary("Get travel comfort recommendation")
      .description(
        "Returns a Travel Comfort Score (0-100) for each month, " +
          "identifies the best month and best season for travel."
      )

  val cityClimateEndpoint: PublicEndpoint[String, (sttp.model.StatusCode, ErrorResponse), CityClimate, Any] =
    endpoint.get
      .in("api" / "v1" / "climate")
      .in(
        query[String]("city")
          .description("City name (case-insensitive)")
          .validate(Validator.minLength(1))
          .validate(Validator.maxLength(100))
      )
      .out(jsonBody[CityClimate])
      .errorOut(
        statusCode.and(jsonBody[ErrorResponse])
      )
      .summary("Get raw climate data for a city")
      .description(
        "Returns the raw 30-year climate normals (temperature, rainfall, humidity, etc.) for every month."
      )

  val healthEndpoint: PublicEndpoint[Unit, Unit, HealthStatus, Any] =
    endpoint.get
      .in("health")
      .out(jsonBody[HealthStatus])
      .summary("Health check")
      .description("Returns service health status including database connectivity.")
