import { Router } from "express"
import uploadFileRoute from "./file-routes/fileUpload.js"
import deleteFileRoute from "./file-routes/fileDelete.js"
import sigupRoute from "./user-routes/signup.js"
import authLoginRoute from "./user-routes/auth-login.js"
import deleteUserRoute from "./user-routes/delete.js"
import logoutRoute from "./user-routes/logout.js"

const router = Router()

router.use(uploadFileRoute)
router.use(deleteFileRoute)
router.use(sigupRoute)
router.use(authLoginRoute)
router.use(deleteUserRoute)
router.use(logoutRoute)

export default router
