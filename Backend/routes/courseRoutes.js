const express = require('express')
const router = express.Router()
const { getCourse, getCourseById} = require('../controllers/courseController')


/**
 * @swagger
 * /api/course:
 *  get:
 *   summary: Courses
 *   description: Legacy compatibility catalogue (bounded; video references are historically public)
 *   responses:
 *    '200':
 *     description: Successful
 *    '503':
 *     description: Server Error
 */
router.get('/', getCourse)

/**
 * @swagger
 * /api/course/{id}:
 *  get:
 *   summary: Course
 *   responses:
 *    '200':
 *     description: Successful
 *    '400':
 *     description: Invalid course id format
 *    '404':
 *     description: Course not found
 *    '503':
 *     description: Server Error
 */
router.get('/:id', getCourseById);

module.exports = router

