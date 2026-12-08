import { Router } from "express"
import { createWriteStream } from 'node:fs'
import { mkdir, unlink } from "node:fs/promises"
import db from "../../database-connection/connection.js"
import { createFileHandler, detectMimeType } from '../../handlers/fileHandler.js'
import { TokenVerify } from '../../middlewares/Auth.js'

const router = Router()

router.post("/files", TokenVerify, async (req, res) => {
  const { handling_success, error, ...infsToRegister } = await createFileHandler(req)

  if (!handling_success) {
    return res.status(400).json({
      status: "error",
      msg: "error in handling file"
    })
  }

  const userName = infsToRegister.user_name
  const fileName = infsToRegister.file_name
  const filePath = `./cloud/${userName}/${fileName}`

  try {
    await mkdir(`./cloud/${userName}/`, { recursive: true })
  } catch (err) {
    return res.status(500).json({
      status: "error",
      msg: "failed to initialize storage directory"
    })
  }

  const WriteFileStream = createWriteStream(filePath)
  
  req.pipe(WriteFileStream)

  WriteFileStream.on("finish", async () => {
    try {
      const detectedMimeType = await detectMimeType(filePath)
      const mimeType = detectedMimeType || infsToRegister.mime_type

      await db.query(
        "INSERT INTO files(id, user_id, file_name, mime_type, size, path) VALUES ($1, $2, $3, $4, $5, $6)",
        [
          infsToRegister.id,
          infsToRegister.user_id,
          infsToRegister.file_name,
          mimeType,
          infsToRegister.size,
          infsToRegister.path
        ]
      )

      return res.status(201).json({
        msg: "File successfully received!",
        status: "success"
      })
    } catch (dbError) {
      await unlink(filePath).catch(() => {})
      return res.status(500).json({
        status: "error",
        msg: "failed to register file in database"
      })
    }
  })

  WriteFileStream.on("error", async () => {
    await unlink(filePath).catch(() => {})
    return res.status(500).json({
      status: "error",
      msg: "failed to save file"
    })
  })
})

export default router
