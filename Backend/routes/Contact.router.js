const express = require('express')
const router = express.Router()
const contactForm = require('../controllers/contact.controller')

/**
 * @swagger
 * /api/form/contact:
 *  post:
 *   summary: Message
 *   requestBody:
 *    description: Bounded support message stored in the demo database
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       type: object
 *       properties:
 *        username:
 *         type: string
 *        email:
 *         type: string
 *        message:
 *         type: string
 *   responses:
 *    '200':
 *     description: Message recorded; no email delivery promised
 */
router.post('/contact', contactForm)

module.exports = router