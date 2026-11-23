import { randomUUID } from 'crypto'

export const createUserHandler = (request)=>{
  let user_id = null
  let username = null
  let email = null
  let password = null

  try{
    user_id = randomUUID()
    email = request.body?.email
    password = request.body?.password

    if (!email || !password) {
      throw new Error("email and password are required")
    }

    username = email.split("@")[0]

    return {
      handling_success: true,
      user_id: user_id,
      username: username,
      email: email,
      password: password
    }

  } catch (err){
    return {
      handling_success: false,
      error: err
    }
  }
}


