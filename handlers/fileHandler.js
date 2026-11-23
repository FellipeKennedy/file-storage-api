import { randomUUID } from 'node:crypto'

const fileHandler = (request) => {
  try {
    const user_name = request.get("x-user-name")
    const user_id = request.get("x-user-id")
    const file_name = request.get("x-file-name")
    const mime_type = request.get("content-type") || "application/octet-stream"
    const size = Number(request.get("content-length")) || 0

    if (!user_name || !user_id || !file_name) {
      throw new Error("missing required file headers (x-user-name, x-user-id, x-file-name)")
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
