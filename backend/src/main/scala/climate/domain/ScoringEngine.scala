package climate.domain

object ScoringEngine:

  /** Pure function: compute a Travel Comfort Score (0–100) from 30-year normals. */
  def calculateScore(data: MeteostatData): Int =
    val base = 100.0

    // Temperature deviation from ideal 22 °C
    val tempPenalty = math.abs(data.avgTemp - 22.0) * 1.5

    // Heat spike above 28 °C high
    val heatPenalty = math.max(0.0, data.avgHighTemp - 28.0) * 2.0

    // Rainfall penalty, capped at 25 points
    val rainPenalty = math.min(25.0, data.totalRainfall * 0.1)

    // Humidity penalty (only when warm)
    val humidityPenalty = data.humidity match
      case Some(h) if data.avgTemp > 20.0 => math.max(0.0, (h - 50.0) * 0.4)
      case _                              => 0.0

    // Wind chill penalty above 15 km/h
    val windPenalty = data.windSpeed match
      case Some(w) => math.max(0.0, (w - 15.0) * 1.2)
      case None    => 0.0

    // Sunshine bonus (minutes → capped at 10 pts)
    val sunshineBonus = data.sunshineMinutes match
      case Some(s) => math.min(10.0, s / 2000.0)
      case None    => 0.0

    val raw = base - tempPenalty - heatPenalty - rainPenalty -
      humidityPenalty - windPenalty + sunshineBonus

    math.max(0, math.min(100, math.round(raw).toInt))

  /** A score ≥ 75 counts as a "prime" travel month. */
  def isPrime(score: Int): Boolean = score >= 75

  val MonthNames: Map[Int, String] = Map(
    1  -> "January",
    2  -> "February",
    3  -> "March",
    4  -> "April",
    5  -> "May",
    6  -> "June",
    7  -> "July",
    8  -> "August",
    9  -> "September",
    10 -> "October",
    11 -> "November",
    12 -> "December"
  )

  def monthName(month: Int): String =
    MonthNames.getOrElse(month, s"Month-$month")

  val SeasonMonths: Map[String, Set[Int]] = Map(
    "Spring" -> Set(3, 4, 5),
    "Summer" -> Set(6, 7, 8),
    "Autumn" -> Set(9, 10, 11),
    "Winter" -> Set(12, 1, 2)
  )
