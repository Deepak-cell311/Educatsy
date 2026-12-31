const express=require("express");
const {publicCatalog,videoCourse}=require("../controllers/courseController");
module.exports=({dev})=>{
    const router=express.Router();
    /**
     * @swagger
     * /api/catalog:
     *   get:
     *     summary: Public bounded video-course metadata (no video reference)
     *     responses:
     *       '200':
     *         description: Explicit metadata for at most 100 courses
     *       '503':
     *         description: Catalog unavailable or exceeds supported bound
     */
    router.get("/",publicCatalog);
    /**
     * @swagger
     * /api/catalog/{id}/video:
     *   get:
     *     summary: Read a configured video reference using the current opaque learner session cookie
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: string
     *     responses:
     *       '200':
     *         description: Course metadata and valid video ID or null
     *       '401':
     *         description: Sign in required
     *       '404':
     *         description: Course not found
     */
    router.get("/:id/video",videoCourse(dev));
    return router;
};
