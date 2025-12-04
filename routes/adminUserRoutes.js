const express = require("express");
const router = express.Router();

const { protect, authorizeRoles } = require("../Middlewares/authMiddleware");

const {
  getAllUsers,
  getUserById,
  updateUserById,
  deleteUserById,
} = require("../controller/adminUserController");

router.use(protect, authorizeRoles("admin"));


router.get("/users", getAllUsers);   
router.get("/users/:id", getUserById);        
router.put("/users/:id", updateUserById);     
router.delete("/users/:id", deleteUserById); 

module.exports = router;

