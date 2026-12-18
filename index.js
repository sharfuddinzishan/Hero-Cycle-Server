const { MongoClient, ObjectId } = require('mongodb');
require('dotenv').config();
const express = require('express');
const app = express();
const router = express.Router();
const cors = require('cors');
var admin = require("firebase-admin");
const stripe = process.env.STRIPE_SECRET_KEY ? require('stripe')(process.env.STRIPE_SECRET_KEY) : null;
// Middleware
app.use(express.json());
app.use(cors());

const PORT = process.env.PORT || 4000;

// Firebase Admin Service Account
let firebaseAdmin = null;
if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    try {
        var serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        firebaseAdmin = admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
    } catch (error) {
        console.log('Firebase service account is not correct');
    }
}

// Middleware Verify Token
async function verifyToken(req, res, next) {
    if (!firebaseAdmin) {
        return res.status(503).send({ message: 'Firebase is not set up yet.' });
    }
    if (req.headers?.authorization?.startsWith('Bearer ')) {
        const idToken = req.headers.authorization.split('Bearer ')[1];
        try {
            const decodeUser = await admin.auth().verifyIdToken(idToken);
            req.decodedUserMail = decodeUser.email;
        }
        catch (error) {
            console.log('Token verify failed', error.message);
        }
    }
    next();
}

// MongoDB connection. One connection is reused for all request.
let usersCollection;
let cyclesCollection;
let ordersCollection;
let reviewsCollection;
let dbPromise;
const connectDB = () => {
    if (!dbPromise) {
        dbPromise = (async () => {
            const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
            await client.connect();
            usersCollection = client.db('herocycle').collection('users');
            cyclesCollection = client.db('herocycle').collection('cycles');
            ordersCollection = client.db('herocycle').collection('orders');
            reviewsCollection = client.db('herocycle').collection('reviews');
        })().catch(error => {
            dbPromise = null;
            throw error;
        });
    }
    return dbPromise;
}

router.use(async (req, res, next) => {
    if (req.path === '/' || req.path === '/create-payment-intent') return next();
    if (!process.env.MONGODB_URI) {
        return res.status(503).send({ message: 'Database is not set up yet.' });
    }
    try {
        await connectDB();
        next();
    } catch (error) {
        res.status(503).send({ message: 'Database connection failed.' });
    }
});


const herocycle = () => {
        // Check Server is Ok or Not
        router.get('/', (req, res) => {
            res.send('Welcome Hero Cycle App');
        })

        /********************************* USERS***************************************** */
        // Add New User
        router.post('/users', async (req, res) => {
            const userInfo = req.body
            const result = await usersCollection.insertOne(userInfo);
            res.send(result);
        })

        // Check user is exist or not
        router.get('/user', async (req, res) => {
            const email = req.query.email
            const query = { email }
            const user = await usersCollection.findOne(query);
            res.send(user);
        })

        // Check user is admin or not
        router.get('/user/admin', async (req, res) => {
            const email = req.query.email
            let isAdmin = false
            const query = { email }
            const user = await usersCollection.findOne(query);
            if (user?.role === 'admin')
                isAdmin = true
            res.send(isAdmin);
        })

        //Make Admin
        router.put('/user/admin', verifyToken, async (req, res) => {
            const user = req.body
            const getDecodeEmail = req.decodedUserMail;
            if (getDecodeEmail) {
                const findUser = { email: getDecodeEmail }
                const getUser = await usersCollection.findOne(findUser);
                if (getUser?.role === 'admin') {
                    const filter = { email: user.email }
                    const options = { upsert: true };
                    const updateDoc = {
                        $set: {
                            role: 'admin'
                        }
                    }
                    const result = await usersCollection.updateOne(filter, updateDoc)
                    res.send(result)
                }
                else {
                    res.send({ status: 401 })
                }
            }
            else {
                res.send({ status: 401 })
            }
        })

        /***************************** Cycles************************** */
        // Post New Cycle 
        router.post('/cycle', verifyToken, async (req, res) => {
            const getSingleCycle = req.body
            const getDecodeEmail = req.decodedUserMail;
            if (getDecodeEmail) {
                const findUser = { email: getDecodeEmail }
                const getUser = await usersCollection.findOne(findUser);
                if (getUser?.role === 'admin') {
                    const result = await cyclesCollection.insertOne(getSingleCycle);
                    res.send(result);
                }
                else {
                    res.send({ status: 401 })
                }
            }
            else {
                res.send({ status: 401 })
            }
        })

        // Update Cycle 
        router.put('/cycle', verifyToken, async (req, res) => {
            const getSingleCycle = req.body
            const getDecodeEmail = req.decodedUserMail;
            if (getDecodeEmail) {
                const findUser = { email: getDecodeEmail }
                const getUser = await usersCollection.findOne(findUser);
                if (getUser?.role === 'admin') {
                    const filter = { _id: new ObjectId(getSingleCycle._id) }
                    const updateDoc = {
                        $set: {
                            model: getSingleCycle.model,
                            price: getSingleCycle.price,
                            frameSize: getSingleCycle.frameSize,
                            weight: getSingleCycle.weight,
                            material: getSingleCycle.material,
                            preferAge: getSingleCycle.preferAge,
                            gender: getSingleCycle.gender,
                            category: getSingleCycle.category,
                            status: getSingleCycle.status,
                            picture: getSingleCycle.picture,
                            overview: getSingleCycle.overview
                        }
                    }
                    const result = await cyclesCollection.updateOne(filter, updateDoc)
                    res.send(result)
                }
                else {
                    res.send({ status: 401 })
                }
            }
            else {
                res.send({ status: 401 })
            }
        })

        // Get All Cycles 
        // Limit retrived if Bycycles Component call from homepage
        router.get('/cycles', async (req, res) => {
            const queryLimit = Number(req.query.limit);
            let result;
            if (queryLimit) {
                result = await cyclesCollection.find({}).limit(queryLimit).toArray();
            }
            else
                result = await cyclesCollection.find({}).toArray();
            // Cache for fast load
            res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
            res.set('Netlify-CDN-Cache-Control', 'public, durable, s-maxage=300, stale-while-revalidate=600');
            res.send(result);
        })

        // Get Single Cycle by CycleID
        router.get('/cycles/:cycleID', async (req, res) => {
            const getCycleID = req.params.cycleID
            if (getCycleID === 'undefined') {
                res.send({ status: 401 })
            }
            else {
                const query = { _id: new ObjectId(getCycleID) }
                const cycle = await cyclesCollection.findOne(query);
                // Cache for fast load
                res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
                res.set('Netlify-CDN-Cache-Control', 'public, durable, s-maxage=300, stale-while-revalidate=600');
                res.send(cycle);
            }
        })

        // Delete Single Cycle 
        router.delete('/cycles/:cycleID', async (req, res) => {
            const getCycleID = req.params.cycleID
            const filter = { _id: new ObjectId(getCycleID) }
            const result = await cyclesCollection.deleteOne(filter)
            res.send(result)
        })
        /*********************************** Order *************************************** */
        // Add New Order 
        router.post('/order', verifyToken, async (req, res) => {
            const getOrder = req.body
            console.log('hello ', req.body)
            const getDecodeEmail = req.decodedUserMail;
            if (getDecodeEmail) {
                const findUser = { email: getDecodeEmail }
                const getUser = await usersCollection.findOne(findUser);
                if (getUser?.role) {
                    const result = await ordersCollection.insertOne(getOrder);
                    res.send(result);
                }
                else {
                    res.send({ status: 401 })
                }
            }
            else {
                res.send({ status: 401 })
            }
        })

        // Get All Orders By Email
        router.get('/user/orders', verifyToken, async (req, res) => {
            const email = req.query.email
            const getDecodeEmail = req.decodedUserMail;
            if (!getDecodeEmail) {
                return res.send({ status: 401 })
            }
            const findUser = { email: getDecodeEmail }
            const getUser = await usersCollection.findOne(findUser);
            if (email) {
                if (email === getDecodeEmail || getUser?.role === 'admin') {
                    const result = await ordersCollection.find({ email }).toArray();
                    res.send(result)
                }
                else {
                    res.send({ status: 401 })
                }
            }
            else if (getUser?.role === 'admin') {
                const result = await ordersCollection.find({}).toArray();
                res.send(result)
            }
            else {
                res.send({ status: 401 })
            }
        })

        // Get Single Order by OrderID
        router.get('/orders/:orderID', verifyToken, async (req, res) => {
            const getOrderID = req.params.orderID
            const getDecodeEmail = req.decodedUserMail;
            if (!getDecodeEmail) {
                return res.send({ status: 401 })
            }
            const query = { _id: new ObjectId(getOrderID) }
            const order = await ordersCollection.findOne(query);
            const findUser = { email: getDecodeEmail }
            const getUser = await usersCollection.findOne(findUser);
            if (order?.email === getDecodeEmail || getUser?.role === 'admin') {
                res.send(order);
            }
            else {
                res.send({ status: 401 })
            }
        })

        // // Update Single Order 
        // router.put('/order', verifyToken, async (req, res) => {
        //     const getSingleOrder = req.body
        //     const getDecodeEmail = req?.decodedUserMail;
        //     console.log('Now Admin Update ', getDecodeEmail)
        //     const filter = { _id: new ObjectId(getSingleOrder._id) }
        //     const updateDoc = {
        //         $set: {
        //             orderBy: getSingleOrder.orderBy,
        //             shippingAddress: getSingleOrder.shippingAddress,
        //             orderNotes: getSingleOrder.orderNotes,
        //             email: getSingleOrder.email,
        //             price: getSingleOrder.price,
        //             model: getSingleOrder.model,
        //             cycleID: getSingleOrder.cycleID,
        //             orderStatus: getSingleOrder.orderStatus,
        //         }
        //     }
        //     const result = await ordersCollection.updateOne(filter, updateDoc)
        //     res.send(result)
        // })

        // Update Single Order
        router.put('/order', verifyToken, async (req, res) => {
            const getSingleOrder = req.body
            const getDecodeEmail = req.decodedUserMail;
            if (getDecodeEmail) {
                const findUser = { email: getDecodeEmail }
                const getUser = await usersCollection.findOne(findUser);
                if (getUser?.role) {
                    console.log('inside', getDecodeEmail)
                    const filter = { _id: new ObjectId(getSingleOrder._id) }
                    // const filter = { _id: new ObjectId(getSingleOrder._id), email: getDecodeEmail }
                    console.log(filter)
                    const updateDoc = {
                        $set: {
                            orderBy: getSingleOrder.orderBy,
                            shippingAddress: getSingleOrder.shippingAddress,
                            orderNotes: getSingleOrder.orderNotes,
                            email: getSingleOrder.email,
                            price: getSingleOrder.price,
                            model: getSingleOrder.model,
                            cycleID: getSingleOrder.cycleID,
                            orderStatus: getSingleOrder.orderStatus,
                        }
                    }
                    const result = await ordersCollection.updateOne(filter, updateDoc)
                    res.send(result)
                }
                else {
                    res.send({ status: 401 })
                }
            }
            else {
                res.send({ status: 401 })
            }
        })

        // Cancel Single Order 
        router.put('/order/:orderID', verifyToken, async (req, res) => {
            const getOrderID = req.params.orderID
            const orderStatus = req.query.action
            console.log(getOrderID, orderStatus)
            const getDecodeEmail = req.decodedUserMail;
            console.log('getDecodeEmail', getDecodeEmail)
            const filter = { _id: new ObjectId(getOrderID) }
            const updateDoc = {
                $set: {
                    orderStatus
                }
            }
            const result = await ordersCollection.updateOne(filter, updateDoc)
            console.log(result)
            res.send(result)
        })

        // Delete Single Order 
        router.delete('/order/:orderID', verifyToken, async (req, res) => {
            const getOrderID = req.params.orderID
            const getDecodeEmail = req.decodedUserMail;
            const filter = { _id: new ObjectId(getOrderID) }
            const result = await ordersCollection.deleteOne(filter)
            console.log(result)
            res.send(result)
        })

        /*********************************Review***************************************** */
        // Add Review
        router.post('/reviews', verifyToken, async (req, res) => {
            console.log('Review body', req.body)
            const getDecodeEmail = req.decodedUserMail;
            const reviewBody = req.body
            if (getDecodeEmail) {
                const findUser = { email: getDecodeEmail }
                const getUser = await usersCollection.findOne(findUser);
                if (getUser?.role === 'user') {
                    const result = await reviewsCollection.insertOne(reviewBody);
                    res.send(result);
                }
                else {
                    res.send({ insertedId: 0 })
                }
            }
            else {
                res.send({ insertedId: 0 })
            }
        })

        // Get All Reviews
        router.get('/reviews', async (req, res) => {
            const order = await reviewsCollection.find({}).toArray();
            // Cache for fast load
            res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
            res.set('Netlify-CDN-Cache-Control', 'public, durable, s-maxage=300, stale-while-revalidate=600');
            res.send(order);
        })
        // Get Reviews of a user
          router.get('/user/reviews', async (req, res) => {
            const email = req.query.email
            let query = { email }
            let result
            // console.log('Boolean ', email !== 'undefined', typeof email)
            if (email) {
                const user = await usersCollection.findOne(query);
                if (user?.role) {
                    result = await reviewsCollection.find(query).toArray();
                    res.send(result)
                }
                else {
                    res.send({ status: 401 })
                }
            }
            else {
                result = await ordersCollection.find({}).toArray();
                if (result.length)
                    res.send(result)
                else
                    res.send({ status: 401 })
            }
        })

        // Delete Review
        router.delete('/reviews/:reviewID', verifyToken, async (req, res) => {
            const getDecodeEmail = req.decodedUserMail;
            const reviewID = req.params.reviewID
            console.log(getDecodeEmail, reviewID)
            if (getDecodeEmail) {
                console.log('inside review')
                const filter = { _id: new ObjectId(reviewID) }
                const findUser = { email: getDecodeEmail }
                const getUser = await usersCollection.findOne(findUser);
                if (getUser?.role === 'user') {
                    console.log('Start review action')
                    const result = await reviewsCollection.deleteOne(filter)
                    res.send(result)
                }
                else {
                    res.send({ deletedCount: 0 })
                }
            }
            else {
                res.send({ deletedCount: 0 })
            }
        })

            /*******************************Payment***************************************** */
        // Add Payment
        router.put('/payment/order', async (req, res) => {
            const payment=req.body;
            console.log('Payment Body', payment)
            const id =payment.transationDetails.getOrderId;
            console.log("payment id ",id)
    
            const transactionID =payment.transationDetails.transactionID;
            console.log("transa id ",transactionID)
            const filter ={_id:new ObjectId(id)};
            const updatedDoc={
                $set:{
                    paid:true,
                    transactionid:transactionID,
                    orderStatus:'confirm'
                }
            }
                    const result = await ordersCollection.updateOne(filter, updatedDoc)
                    res.send(result)
        })
        // Payment Calculate
            router.post('/create-payment-intent',async (req, res) => {
            if (!stripe) {
                return res.status(503).send({ message: 'Payment is not set up yet.' });
            }
            console.log('Body ',req.body)
            const booking = req.body;
    
            const price = booking.price;
            console.log("price now",typeof price)
            const amount = price ;
            console.log("amount now",typeof amount)


            const paymentIntent = await stripe.paymentIntents.create({
                currency: 'usd',
                amount: amount,
                "payment_method_types": [
                    "card"
                ]
            });
            res.send({
                clientSecret: paymentIntent.client_secret,
            });
        });
}
herocycle();

app.use('/.netlify/functions/api', router);
app.use('/api', router);
app.use('/', router);

app.use((error, req, res, next) => {
    if (error.message?.includes('ObjectId') || error.message?.includes('BSON')) {
        return res.send({ status: 401 });
    }
    console.log(error.message);
    res.status(500).send({ message: 'Something went wrong.' });
});

if (require.main === module) {
    app.listen(PORT, () => console.log('Connect Hero Cycle'));
}

module.exports = app;