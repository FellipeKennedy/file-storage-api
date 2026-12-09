import 'dotenv/config'
import e from 'express'
import db from './database-connection/connection.js'
import routes from './routes/routes.js'
import cookieParser from 'cookie-parser';
import cors from 'cors'

// configurations
const app = e()
app.use(cors({origin: "http://localhost:3000", credentials: true}))
app.use(e.json())
app.use(cookieParser())
app.use(routes)

// enviroiment variables
const PORT = process.env.PORT

const cleanupBlacklist = () =>
  db.query("DELETE FROM blacklist_tokens WHERE expires_at <= NOW()")
    .catch(err => console.error("blacklist cleanup failed:", err.message))

const start = async ()=>{
  try {
    await db.query("SELECT 1")
    console.log("Database connected successfully")

    await cleanupBlacklist()
    const cleanupTimer = setInterval(cleanupBlacklist, 30 * 60 * 1000)

    const server = app.listen(PORT, ()=>{
      console.log(`Server running on port ${PORT}`)
    })

    const shutdown = () => {
      clearInterval(cleanupTimer)
      server.close(() => {
        db.end().finally(() => process.exit(0))
      })
    }

    process.on("SIGTERM", shutdown)
    process.on("SIGINT", shutdown)
  } catch (error) {
    console.error("Database connection failed. Ensure PostgreSQL is running. Error:", error.message)
    process.exit(1)
  }
}

start()
