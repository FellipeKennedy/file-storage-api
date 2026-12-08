import { Router } from "express"
import { TokenVerify, FileAccessVerify } from "../../middlewares/Auth.js"
import { createReadStream } from "fs"
import { join } from "path"

const router = Router()

router.get("/files/:id", TokenVerify, FileAccessVerify, (req, res)=>{
  const file = req.file
  const fileDownloadStream = createReadStream(join(process.cwd(), file.path))

  fileDownloadStream.on("error", ()=>{
    if (!res.headersSent){
      return res.status(404).json({status: "err", msg: "file not found on disk"})
    }

    res.destroy()
  })

  fileDownloadStream.on("open", ()=>{
    const fileName = file.file_name.replace(/["\r\n]/g, "")

    res.setHeader("Content-Type", file.mime_type || "application/octet-stream")
    res.setHeader("Content-Disposition", `inline; filename="${fileName}"`)

    fileDownloadStream.pipe(res)
  })
})

export default router
