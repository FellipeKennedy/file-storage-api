import { unlink } from "fs/promises"
import { TokenVerify, FileAccessVerify } from "../../middlewares/Auth.js"
import db from "../../database-connection/connection.js"
import { Router } from "express"
import { join } from "path"

const router = Router()

router.delete("/files/:id", TokenVerify, FileAccessVerify, async (req, res)=>{
  const fileID = req.params?.id

  try{ 
    const { rows } = await db.query("SELECT path FROM files WHERE id = $1", [fileID])
    await unlink(join(process.cwd(), rows[0].path))
    await db.query("DELETE FROM files WHERE id = $1", [fileID])

    return res.status(204).send()
  } catch (err){
    return res.status(500).json({status: "err", msg: "Internal Server Error"})
  }
})

export default router
