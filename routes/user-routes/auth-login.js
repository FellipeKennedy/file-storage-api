import express from "express";
import jwt from "jsonwebtoken";
import { LoginVerify } from "../../middlewares/Auth.js";
import { randomUUID } from "crypto"


const router = express.Router();
router.use(express.json());

router.post("/auth/users", LoginVerify, (req, res) => {
  try {
    const jwt_user_payload = {
      id: req.user.id,
      email: req.user.email,
      jti: randomUUID()
    };

    const jwt_sign = jwt.sign(jwt_user_payload, process.env.JWT_STRING, { expiresIn: "15m" });

    res.cookie("token", jwt_sign, {httpOnly: true, sameSite: true});
    return res.status(200).json({
      status: "ok",
      msg: "login successful"
    });
  } catch (err) {
    return res.status(500).json({ status: "error", msg: "server error, try again later" });
  }
});

export default router;
