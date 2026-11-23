import { Router } from "express"
import db from "../../database-connection/connection.js"
import { TokenVerify } from "../../middlewares/Auth.js"

const router = Router()

router.delete("/users", TokenVerify, async (req, res)=>{
  const user_id = req.user.id

  const user = await db.query("SELECT * FROM users WHERE id = $1", [user_id])

  if(user.rows == 0){
    return res.status(401).json({err: "user not found"})
  }

  try{
    await db.query("DELETE FROM users WHERE id = $1", [user_id])

    return res.status(204).send("")
  } catch (err){
    return res.status(500).send("error in user deleting")
  }
})

export default router
