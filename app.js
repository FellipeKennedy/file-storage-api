import 'dotenv/config'
import e from 'express'
import db from './database-connection/connection.js'
import routes from './routes/routes.js'
import cookieParser from 'cookie-parser';

// configurations
const app = e()
app.use(e.json())
app.use(cookieParser())
app.use(routes)

// enviroiment variables
const PORT = process.env.PORT

const start = async ()=>{
  try {
    await db.query("SELECT 1")
    console.log("Database connected successfully")

    app.listen(PORT, ()=>{
      console.log(`Server running on port ${PORT}`)
    })
  } catch (error) {
    console.error("Database connection failed. Ensure PostgreSQL is running. Error:", error.message)
    process.exit(1)
  }
}

start()
