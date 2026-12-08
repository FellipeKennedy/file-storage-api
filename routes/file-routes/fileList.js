import { Router } from "express"
import db from "../../database-connection/connection.js"
import { TokenVerify } from "../../middlewares/Auth.js"
import { getFilesHandler } from "../../handlers/fileListHandler.js"

const router = Router()

const sortColumns = {
  size: "size",
  type: "mime_type",
  file_name: "file_name"
}

router.get("/files", TokenVerify, async (req, res) => {
  const { limit, offset, sort, order } = getFilesHandler(req)
  const column = sortColumns[sort] || "size"
  const direction = order === "asc" ? "ASC" : "DESC"

  const queryString = `
    SELECT * FROM files
    WHERE user_id = $1
    ORDER BY ${column} ${direction} NULLS LAST, id ASC
    LIMIT $2 OFFSET $3
  `

  try {
    const query = await db.query(queryString, [req.user.id, limit, offset])
    return res.status(200).json({ files: query.rows })
  } catch (err) {
    return res.status(500).json({ status: "err", msg: "Internal Server Error" })
  }
})

export default router
