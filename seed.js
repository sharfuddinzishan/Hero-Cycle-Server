const { MongoClient } = require('mongodb');
require('dotenv').config();

// Sample cycle and review for new database.
// If data already have, it will not add again.
const cycles = [
    {
        model: 'Hero Sprint',
        price: '18500',
        frameSize: '26 inch',
        weight: '14000',
        material: 'Steel',
        preferAge: '12',
        gender: 'Male',
        category: 'Mountain',
        status: 'active',
        picture: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=900',
        overview: 'Strong mountain cycle for daily ride and long road. Gear is smooth and brake is good.'
    },
    {
        model: 'Hero City Ride',
        price: '15200',
        frameSize: '24 inch',
        weight: '12500',
        material: 'Alloy',
        preferAge: '10',
        gender: 'Female',
        category: 'City',
        status: 'active',
        picture: 'https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=900',
        overview: 'Light city cycle. Easy to ride in town road and comfortable seat.'
    },
    {
        model: 'Hero Roadster',
        price: '22900',
        frameSize: '28 inch',
        weight: '11000',
        material: 'Aluminium',
        preferAge: '15',
        gender: 'Male',
        category: 'Road',
        status: 'active',
        picture: 'https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?w=900',
        overview: 'Fast road cycle with light frame. Good for long distance ride.'
    },
    {
        model: 'Hero Junior',
        price: '9800',
        frameSize: '20 inch',
        weight: '9500',
        material: 'Steel',
        preferAge: '7',
        gender: 'Male',
        category: 'Kids',
        status: 'active',
        picture: 'https://images.unsplash.com/photo-1471506480208-91b3a4cc78be?w=900',
        overview: 'Small cycle for kids. Strong body and easy balance for new rider.'
    },
    {
        model: 'Hero Trail Pro',
        price: '27500',
        frameSize: '27.5 inch',
        weight: '13500',
        material: 'Alloy',
        preferAge: '16',
        gender: 'Male',
        category: 'Mountain',
        status: 'active',
        picture: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900',
        overview: 'Trail cycle with good suspension. Hill and rough road ride is comfortable.'
    },
    {
        model: 'Hero Classic',
        price: '16800',
        frameSize: '26 inch',
        weight: '15000',
        material: 'Steel',
        preferAge: '14',
        gender: 'Female',
        category: 'City',
        status: 'active',
        picture: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=900',
        overview: 'Classic look cycle for daily use. Simple design and long lasting body.'
    }
];

const reviews = [
    {
        userName: 'Rahim Uddin',
        email: 'rahim@example.com',
        subject: 'Good cycle',
        comment: 'I bought Hero Sprint. Ride is very smooth and delivery was in time',
        rating: 5
    },
    {
        userName: 'Fatema Akter',
        email: 'fatema@example.com',
        subject: 'Nice service',
        comment: 'Cycle quality is good. Price is also reasonable',
        rating: 4
    },
    {
        userName: 'Karim Hasan',
        email: 'karim@example.com',
        subject: 'Happy with order',
        comment: 'Order process was easy and cycle came in good condition',
        rating: 5
    }
];

const seed = async () => {
    if (!process.env.MONGODB_URI) {
        console.log('MONGODB_URI is not set');
        process.exit(1);
    }
    const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    try {
        await client.connect();
        const cyclesCollection = client.db('herocycle').collection('cycles');
        const reviewsCollection = client.db('herocycle').collection('reviews');

        if (await cyclesCollection.countDocuments() === 0) {
            await cyclesCollection.insertMany(cycles);
            console.log('Sample cycles added');
        } else {
            console.log('Cycles already have data');
        }

        if (await reviewsCollection.countDocuments() === 0) {
            await reviewsCollection.insertMany(reviews);
            console.log('Sample reviews added');
        } else {
            console.log('Reviews already have data');
        }
    } finally {
        await client.close();
    }
}

seed().catch(error => {
    console.log(error.message);
    process.exit(1);
});
