const allowedSort = ["size", "type", "file_name"]
const allowedOrder = ["asc", "desc"]

const defaultLimit = 10
const maxLimit = 20
const defaultSort = "size"
const defaultOrder = "desc"

export const getFilesHandler = (request) => {
  const query = request.query || {}

  let limit = Number(query.limit)
  if (!Number.isInteger(limit) || limit < 1) {
    limit = defaultLimit
  }

  if (limit > maxLimit) {
    limit = maxLimit
  }

  let offset = Number(query.offset)
  if (!Number.isInteger(offset) || offset < 0) {
    offset = 0
  }

  let sort = query.sort
  if (!allowedSort.includes(sort)) {
    sort = defaultSort
  }

  let order = String(query.order || "").toLowerCase()
  if (!allowedOrder.includes(order)) {
    order = defaultOrder
  }

  return {
    limit,
    offset,
    sort,
    order
  }
}
