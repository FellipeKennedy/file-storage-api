import jwt from "jsonwebtoken"
import { compare } from "bcryptjs"
import db from "../database-connection/connection.js"

export const TokenVerify = async (request, response, next) =>{
  const token = request.cookies.token
  if(!token){
    return response.status(401).json({msg: "invalid ou not found token"})
  }

  try{
    const decoded = jwt.verify(token, process.env.JWT_STRING)
    const blacklisted = await db.query("SELECT 1 FROM blacklist_tokens WHERE jti = $1", [decoded.jti])
    if(blacklisted.rowCount > 0){
      return response.status(401).json({status: "revoked", msg: "token already revoked"})
    }

    request.user = decoded
  } catch (err) {
    if(err.name == "TokenExpiredError"){
      return response.status(401).json({status: "expired", err: "expired token"})
    }
    if(err.name == "JsonWebTokenError"){
      return response.status(401).json({status: "err", err: "invalid token"})
    }

    return response.status(500).json({status: "err", err: "internal server error"})
  }

  next()
}

export const LoginVerify = async (request, response, next) => {
  const { email, password } = request.body

  if (!email || !password) {
    return response.status(400).json({
      status: "error",
      msg: "email and password are required"
    })
  }

  try {
    const userResult = await db.query("SELECT * FROM users WHERE email = $1", [email])

    if (userResult.rowCount === 0) {
      return response.status(401).json({
        status: "error",
        msg: "invalid credentials"
      })
    }

    const user = userResult.rows[0]
    const passwordMatch = await compare(password, user.password)

    if (!passwordMatch) {
      return response.status(401).json({
        status: "error",
        msg: "invalid credentials"
      })
    }

    request.user = user
    next()
  } catch (err) {
    return response.status(500).json({ status: "error", msg: "server error, try again later" })
  }
}
