import { randomUUID } from 'node:crypto'
import db from '../database-connection/connection.js'

const fileHandler = async (request) => {
  try {
    const query = await db.query("SELECT id, username FROM users WHERE id = $1", [request.user.id])
    const user = query.rows[0]
    const user_name = user.username
    const user_id = user.id
    const file_name = (request.get("x-file-name") || "")
      .split(/[\\/]/)
      .pop()
      .replace(/[^a-zA-Z0-9._-]/g, "_")
    const mime_type = request.get("content-type") || "application/octet-stream"
    const size = Number(request.get("content-length")) || 0

    if (!user_name || !user_id || !file_name || /^\.+$/.test(file_name)) {
      throw new Error("missing required file headers")
    }

    const id = randomUUID()
    const path = `/cloud/${user_name}/${file_name}`

    return {
      handling_success: true,
      id,
      user_name,
      user_id,
      file_name,
      mime_type,
      size,
      path
    }
  } catch (err) {
    return {
      handling_success: false,
      error: err
    }
  }
}

export default fileHandler
