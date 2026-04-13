package climate

import zio.*
import zio.interop.catz.*
import cats.syntax.all.*
import org.http4s.ember.server.EmberServerBuilder
import com.comcast.ip4s.*
import sttp.client3.httpclient.zio.HttpClientZioBackend
import climate.api.Routes
import climate.domain.{ComfortService, ComfortServiceLive}
import climate.infra.{DbInit, CityRepositoryLive, MeteostatClientLive}
import climate.api.Routes.AppTask

object App extends ZIOAppDefault:

  override val run =
    val server = ZIO.scoped {
      for
        _  <- ZIO.logInfo("Starting Climate Comfort API …")
        app = Routes.allRoutes <+> Routes.swaggerRoutes
        _  <- EmberServerBuilder
                .default[AppTask]
                .withHost(host"0.0.0.0")
                .withPort(port"8080")
                .withHttpApp(app.orNotFound)
                .build
                .toScopedZIO
        _  <- ZIO.logInfo("Server running on http://0.0.0.0:8080  — Swagger at /docs")
        _  <- ZIO.never
      yield ()
    }

    server
      .provide(
        HttpClientZioBackend.layer(),
        MeteostatClientLive.layer,
        DbInit.layer,
        CityRepositoryLive.layer,
        ComfortServiceLive.layer
      )
      .tapErrorCause(cause => ZIO.logErrorCause("Server failed", cause))
