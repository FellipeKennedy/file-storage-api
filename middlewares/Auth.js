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

    const { id, username, email } = decoded
    request.user = { id, username, email }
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
    
    const { id, username, email } = user

    request.user = { id, username, email}
    next()
  } catch (err) {
    return response.status(500).json({ status: "error", msg: "server error, try again later" })
  }
}

export const FileAccessVerify = async (request, response, next) => {
  const fileID = request.params?.id

  if (!fileID){
    return response.status(400).json({status: "error", msg: "fileID required!"})
  }

  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

  if (!uuidPattern.test(fileID)){
    return response.status(400).json({status: "error", msg: "invalid file id"})
  }

  const fileExists = await db.query("SELECT * FROM files WHERE id = $1", [fileID])

  if (fileExists.rowCount == 0){
    return response.status(404).json({status: "error", msg: "file does not exists"})
  }
  
  const userID = request.user?.id

  if (fileExists.rows[0].user_id !== userID){
    return response.status(401).json({status: "err", msg: "Unauthorized!"})
  }

  request.file = fileExists.rows[0]

  next()
}
