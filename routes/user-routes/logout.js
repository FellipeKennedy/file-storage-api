import { Router } from "express"
import db from "../../database-connection/connection.js"
import jwt from "jsonwebtoken"

const router = Router()

router.post("/users/logout", async (req, res)=>{
  const token = req.cookies.token

  if(!token){
    return res.json({status: "no-token"})
  }

  let decoded
  try{
    decoded = jwt.verify(token, process.env.JWT_STRING)
  } catch (err){
    res.clearCookie("token")
    return res.status(401).json({status: "invalid", msg: "invalid or expired token"})
  }

  try{
    await db.query("INSERT INTO blacklist_tokens(jti, expires_at) VALUES ($1, to_timestamp($2))", [decoded.jti, decoded.exp])
    res.clearCookie("token")
    return res.status(200).json({status: "ok", msg: "logout successfully"})
  } catch (err){
    return res.status(500).json({status: "error", msg: "server error, try again later"})
  }
})

export default router

