import { Router } from "express"


const router = Router()

router.post("/users/logout", (req, res)=>{
  res.clearCookie("token")
  return res.status(200).json({status: "ok", msg: "logout successfully"})
})

export default router
