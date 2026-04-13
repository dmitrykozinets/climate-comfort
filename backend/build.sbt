ThisBuild / scalaVersion := "3.3.4"
ThisBuild / version      := "0.1.0"

val zioVersion        = "2.1.14"
val zioJsonVersion    = "0.7.3"
val zioCatsVersion    = "23.1.0.3"
val tapirVersion      = "1.11.11"
val http4sVersion     = "0.23.30"
val doobieVersion     = "1.0.0-RC6"
val h2Version         = "2.2.224"
val sttpVersion       = "3.10.2"

name := "climate-comfort-api"

libraryDependencies ++= Seq(
  "dev.zio"                       %% "zio"                      % zioVersion,
  "dev.zio"                       %% "zio-json"                 % zioJsonVersion,
  "dev.zio"                       %% "zio-interop-cats"         % zioCatsVersion,
  "com.softwaremill.sttp.tapir"   %% "tapir-http4s-server-zio" % tapirVersion,
  "com.softwaremill.sttp.tapir"   %% "tapir-json-zio"          % tapirVersion,
  "com.softwaremill.sttp.tapir"   %% "tapir-swagger-ui-bundle" % tapirVersion,
  "org.http4s"                    %% "http4s-ember-server"      % http4sVersion,
  "org.tpolecat"                  %% "doobie-core"              % doobieVersion,
  "org.tpolecat"                  %% "doobie-h2"                % doobieVersion,
  "com.h2database"                 % "h2"                       % h2Version,
  "com.softwaremill.sttp.client3" %% "zio"                      % sttpVersion,
  "com.softwaremill.sttp.client3" %% "zio-json"                 % sttpVersion
)

assembly / mainClass := Some("climate.App")
assembly / assemblyJarName := "climate-server.jar"
assembly / assemblyMergeStrategy := {
  case PathList("META-INF", "maven", "org.webjars", "swagger-ui", "pom.properties") =>
    MergeStrategy.singleOrError
  case PathList("META-INF", "resources", "webjars", "swagger-ui", _ @_*) =>
    MergeStrategy.singleOrError
  case PathList("META-INF", "versions", xs @ _*)  => MergeStrategy.first
  case PathList("META-INF", "services", xs @ _*)  => MergeStrategy.concat
  case PathList("META-INF", xs @ _*)               => MergeStrategy.discard
  case "module-info.class"                         => MergeStrategy.discard
  case x                                           => MergeStrategy.first
}
