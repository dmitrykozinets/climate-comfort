package climate.api

import zio.json.*
import sttp.tapir.Schema

// ---------------------------------------------------------------------------
// API-layer error envelope (serialised to clients)
// ---------------------------------------------------------------------------

final case class ErrorResponse(message: String)

object ErrorResponse:
  given JsonCodec[ErrorResponse] = DeriveJsonCodec.gen[ErrorResponse]
  given Schema[ErrorResponse]    = Schema.derived[ErrorResponse]
