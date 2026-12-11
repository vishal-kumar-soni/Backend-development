import express from 'express';
const app = express();
import Razorpay from 'razorpay';
import { validateWebhookSignature } from 'razorpay/dist/utils/razorpay-utils.js';
import dotenv from 'dotenv';
import path from 'path';
dotenv.config();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});


app.set("view engine", "ejs")
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

app.get('/',(req, res)=>{
   res.render("index.ejs",{key: process.env.RAZORPAY_KEY_ID} );
})

// Create app route for order
app.post('/create-order', async(req, res)=>{
   try {
      const options = {
         amount: req.body.amount * 100,
         currency: "INR",
         receipt: `Receipt_${Date.now()}`
      }

      const order = await razorpay.orders.create(options);
      res.json(order);

   } catch (error) {
      console.log(error);
      res.status(500).json({
         success:false,
         message: "Internal Server Error",
         err:error.message
      })
   }
})

app.post('/verify-payment', (req, res)=>{
   try{
      const {razorpay_order_id, razorpay_payment_id, razorpay_signature} = req.body;
      const secret = process.env.RAZORPAY_KEY_SECRET;
      const body = razorpay_order_id + "|" + razorpay_payment_id;

      const isValidSignature = validateWebhookSignature(body, razorpay_signature, secret);
      
      if(isValidSignature){
         res.status(200).json({
            success:true,
            message: "Payment verified successfully"
         })
      }else{
         res.status(400).json({
            success:false,
            message: "Payment verification failed"
         })
      }

   }catch(error){
      console.log(error);
      res.status(500).json({
         success:false,
         message: "Interval server error",
         err:error.message
      })
   }
})

app.get('/payment-success',(req, res)=>{
   res.sendFile(path.join(import.meta.dirname, "views/success.html"));
})

const port = process.env.PORT || 4000;
app.listen(port, ()=>{
   console.log("Server is running in port", port);
})