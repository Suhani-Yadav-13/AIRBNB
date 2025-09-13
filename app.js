// PHASE 1
// Part A basic crud operation and website creation
// Part B styling of css and bootstrap
// Part C Form Validation(client) - using required & novalidate of bs(bootstrap),
// Success & Failure msgs in form validation - using valid & invalid-feedback

// PHASE 2
// PASSWORD STORED in DB is ALWAYS IN HASHED FORM(unreadable form) AND, NOT IN THE ACTUAL TEXT AS IT WAS.
// USE HASHING() FOR CONVERSION eg SHA256(not much good), MD5, CRC, bcyrpt
// SALTING:- a technique to protct passwords stored in dbs by adding a string of 32 or more chars and then hashing them.
// NOTE- EVERY COMP. HAS ITS OWN SALT
// PASSPORT- an authentication middleware for Node.js, it uses “strategies” to support different authentication methods.
// eg- local, google, spotify, insta, fb, linkedIn etc
// passport-local for autheenticating with username n password.
// *res.locals is a special object where you can put data you want to be available in all templates without passing them manually every time.
// authentication & authorisation for login/signup, review, edit/delete etc

//PHASE 3
// MORE FEATURES ADDED - USEFUL FOR THIS SPECIFIC PROJECT MAINLY/ONLY
// MVC - a software design pattern used to separate concerns in an application.
// IN SHORT, Model → Data + Logic, View → Presentation, Controller → (EXPRESS)Request handler & decision maker
// ROUTER.route - shortcut method in Express to define multiple HTTP methods (GET, POST, PUT, DELETE, etc.) on the common path.
// REVIEW STARS
// IMAGE UPLOAD INSTEAD OF IMAGE LINK
// -----Previously -> user give image link -> saves in mongodb, but now
// ---user upload files -> saves in 3rd party server (Azure, cloud etc) -> links of that stored image is saved in mongodb
// MULTER - FOR UPLOADING FILES
// ENV & DOTENV
// CLOUDINARY - TO UPLOAD DATA ON THE CLOUD, RATHER THAN UPLOADS(LOCALLY, USING MULTER)
// MAP - leaflet
// GEOCODING - process of converting addresses(street addr) into geogrphic coordinates(Lati, Longi)

// DEPLOYMENT - MONGO ATLAS FOR STORING DATA ON CLOUD
// RENDER to host project
// QqpYAtCMRA4ovOU4 = PASSWORD CLOUD, suhani23_db_user 
// connect link node.js = mongodb+srv://suhani23_db_user:QqpYAtCMRA4ovOU4@cluster0.ntolkmf.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0


// PASSWORD - @123, USERNAME - Shradha, Khapra - @321

// DOTENV - when in development phase, in production phase value set to production
if (process.env.NODE_ENV != "production") {
  require("dotenv").config();
}
// console.log(process.env);
console.log(process.env.SECRET);

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const ExpressError = require("./utils/ExpressError.js");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");

// express router
const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");

// const MONGO_URL = "mongodb://127.0.0.1:27017/wonderworld";  
const dbURL = process.env.ATLASDB_URL;

main()
  .then(() => {
    console.log("connected to DB");
  })
  .catch((err) => {
    console.log(err);
  });

async function main() {
  await mongoose.connect(dbURL);
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.engine("ejs", ejsMate);

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));

// Serve static files
app.use(express.static(path.join(__dirname, "/public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads"))); // 👈 Add this


const store = MongoStore.create({
  mongoUrl: dbURL,
  crypto: {
    secret: process.env.SECRET,
  },
  touchAfter: 24 * 3600,
});

store.on("error", () => {
  console.log("ERROR in MONGO SESSION STORE", err);
});

// demo of express sessions
const sessionOptions = {
  store,
  secret: process.env.SECRET,
  resave: false,
  saveUninitialized: true,
  cookie: {
    expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
    maxAge: 7 * 24 * 60 * 60 * 1000, // expires/maxAge - date after 7 days and after 7 days it will asks for re-login if loggedin in any website
    httpOnly: true, // used for security purposes
  },
};


// all these will always be written before routes else not work
app.use(session(sessionOptions));
app.use(flash()); // for flash 1st line, 2nd at listing.js, 4th flash.ejs created for styling

app.use(passport.initialize()); // init passport for each request before using it
app.use(passport.session()); // keeps a logged-in user’s data stored in the session and restores it on subsequent requests.

// LocalStrategy → checks credentials locally (not via Google/Facebook).
// User.auth() → is a helper method, It handles comparing the password hash, checking username, etc.
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser()); // Saves user ID in the session.
passport.deserializeUser(User.deserializeUser()); // Use that ID to get the full user details back

// for flash 3rd line
app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currUser = req.user; // written here, bcoz req.user cannot be directly used
  next();
});

// Practice example
// app.get("/demouser", async(req, res) => {
//   let fakeUser = new User({
//     email: "student@gmail.com",
//     username: "delta-student"  // did not decl in schema but can be added automatically
//   });

//   // storing the above user && saves the password automatically in DB
//   // syntax- register(user, password, callback(if any))
//   // register also check if the username is unique or not, no need to do it manually
//   let registeredUser = await User.register(fakeUser, "helloworld");
//   res.send(registeredUser);
// });

// ****
app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter);
app.use("/", userRouter);

// custom error handler - ExpressError
app.use((req, res, next) => {
  // this will shows when user searches for the route or path that doesn't exists
  next(new ExpressError(404, "Page Not Found")); // like in this project search for /list, /random, /etc
});

app.use((err, req, res, next) => {
  // let {statusCode, message} = err;
  let { statusCode = 500, message = "Something went wrong" } = err; // if no value in err then these default value will work
  res.status(statusCode).render("error.ejs", { err }); // (not in good way)will show actual error message if entered abcd in price while adding new listings

  //(for good design, using error.js)
  // res.render("error.ejs", {err});
});

app.listen(7000, () => {
  console.log("server is listening to port 7000");
});
