import User from "../models/User.js";
import Project from "../models/Project.js";
import Deployment from "../models/Deployment.js";
import Session from "../models/Session.js";

// @desc    Get Admin Dashboard Stats
// @route   GET /api/admin/stats
// @access  Private/Admin
export const getAdminStats = async (req, res, next) => {
  try {
    const usersCount = await User.countDocuments();
    const projectsCount = await Project.countDocuments();
    const deploymentsCount = await Deployment.countDocuments();

    res.json({
      users: usersCount,
      projects: projectsCount,
      deployments: deploymentsCount,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get All Registered Users
// @route   GET /api/admin/users
// @access  Private/Admin
export const getAllUsers = async (req, res, next) => {
  try {
    // Explicitly exclude password/sensitive data just in case
    const users = await User.find().select("-password -__v");
    res.json(users);
  } catch (err) {
    next(err);
  }
};

// @desc    Get All Active Platform Projects
// @route   GET /api/admin/projects
// @access  Private/Admin
export const getAllProjects = async (req, res, next) => {
  try {
    // Populate projects with owner details
    const projects = await Project.find()
      .populate("userId", "name email avatar")
      .select("-logs -__v")
      .sort({ createdAt: -1 });

    res.json(projects);
  } catch (err) {
    next(err);
  }
};

// @desc    Toggle User Block Status
// @route   PATCH /api/admin/users/:id/block
// @access  Private/Admin
export const toggleUserBlock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const adminId = req.user?._id || req.user?.userId || req.user?.id;

    if (adminId && id === adminId.toString()) {
      return res.status(400).json({ success: false, message: "You cannot block yourself." });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    user.isBlocked = !user.isBlocked;
    await user.save();

    if (user.isBlocked) {
      await Session.updateMany({ userId: id }, { isValid: false });
    }

    res.json({ success: true, message: `User status updated. Blocked: ${user.isBlocked}`, isBlocked: user.isBlocked });
  } catch (err) {
    next(err);
  }
};

// @desc    Update User Role
// @route   PATCH /api/admin/users/:id/role
// @access  Private/Admin
export const updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    const adminId = req.user?._id || req.user?.userId || req.user?.id;

    if (!["user", "moderator", "admin"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role value." });
    }

    if (adminId && id === adminId.toString() && role !== "admin") {
      return res.status(400).json({ success: false, message: "You cannot demote yourself." });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    user.role = role;
    await user.save();

    res.json({ success: true, message: `User role updated to ${role}`, role: user.role });
  } catch (err) {
    next(err);
  }
};
