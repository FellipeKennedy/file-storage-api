import express from "express"
import db from "../../database-connection/connection.js"
import { createUserHandler } from "../../handlers/userHandler.js"
import { hash } from "bcryptjs"

const router = express.Router()
router.use(express.json())

router.post("/users", async(req, res)=>{
  const { handling_success, error, ...user } = createUserHandler(req) 

  if(!handling_success){
    return res.status(400).json({
      status: "error",
      msg: "invalid or missing user data"
    })
  }

  const user_exists = await db.query("SELECT * FROM users WHERE email = $1", [user.email])
  if(user_exists.rowCount != 0){
    return res.status(409).json({
      msg: "error in creating user",
      reason: "user already exists"
    })
  }

  try {
    user.password = await hash(user.password, 10)

    await db.query("INSERT INTO users(id, username, email, password) VALUES($1, $2, $3, $4)", [
      user.user_id,
      user.username,
      user.email,
      user.password
    ])

    return res.status(201).json({
      status: "ok",
      msg: "user created"
    })
  } catch (err){
    return res.status(500).json({status: "error", msg: "server error, try again later"})
  }
})

export default router
