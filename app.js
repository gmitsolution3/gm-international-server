import express, { json } from "express";
import cors from "cors";
import {
  ClientSession,
  MongoClient,
  ObjectId,
  ServerApiVersion,
} from "mongodb";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const port = 5000;

app.use(express.json());
app.use(cors());

const uri = process.env.MONGODBURL;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // await client.connect();
    const db = client.db("GM_International");
    const scholarshipPackage = db.collection("scholarship_package_management");
    const applicationSubmitCollection = db.collection(
      "application_submit_by_user"
    );
    const manageUniversity = db.collection("university_management");
    const usersCollection = db.collection("users");
    const formDataDB = db.collection("visa_ui_form_data");
    const fileDataDB = db.collection("visa_ui_file_data");
    const touristPackage = db.collection("tourist_packages");
    const touristPackageUserBooking = db.collection(
      "tourist_package_booking_user"
    );
    const medicalPackages = db.collection("medical_packages");
    const dbMedicalList = db.collection("medical_list");

    const medicalAppointmentForm = db.collection(
      "medical_appointment_form_by_users"
    );

    const dbCompany = db.collection("company_list");

    const businessApplicationForm = db.collection("business_application_form");
    const dbBusinessDeal = db.collection("business_deal_form");
    const dbBusinessPackage = db.collection("business-package");
    const visa_application_form = db.collection("visa_application");
    const dbB2bPartner = db.collection("b2b_partner_apply");
    const dbB2BUser = db.collection("B2B_users");

    app.get("/admin/scholarship-package-management", async (req, res) => {
      const data = await scholarshipPackage.find().toArray();

      res.send(data);
    });

    app.get("/users/user-role", async (req, res) => {
      const email = req.query.email;
      if (!email) {
        return res.send({ userRole: "user" });
      }
      const query = { email: email };
      const user = await usersCollection.findOne(query);
      if (!user) {
        return res.send({ userRole: "user" });
      }
      res.send({ userRole: user.userRole });
    });

    app.get("/user/application-status", async (req, res) => {
      const email = req.query.email;

      if (!email) {
        return res.send({ status: "No applications found" });
      }
      const query = { createdBy: email };
      const applications = await applicationSubmitCollection
        .find(query)
        .sort({ createdBy: -1 })
        .toArray();
      if (applications.length === 0) {
        return res.send({ status: "No applications found" });
      }
      res.send(applications);
    });

    app.get("/user/get-profile-info", async (req, res) => {
      const email = req.query.email;
      if (!email) {
        return res.send({ message: "Email is not exit in your query" });
      }
      const query = { email: email };
      const user = await usersCollection.findOne(query);
      if (!user) {
        return res.send({ message: "User not found" });
      }
      res.send(user);
    });

    app.get("/user/get-avatar", async (req, res) => {
      const email = req.query.email;

      if (!email) {
        return res.send({ message: "Email is not exit in your query" });
      }

      const query = { email: email };
      const user = await usersCollection.findOne(query);

      if (!user) {
        return res.send({ message: "user not found" });
      }
      res.json({ avatar: user.avatar });
    });

    app.patch("/user/update-application/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const updatedData = { ...req.body };

        delete updatedData._id;

        if (!updatedData || Object.keys(updatedData).length === 0) {
          return res.status(400).json({ message: "No fields to update" });
        }

        const filter = { _id: new ObjectId(id) };
        const updateDoc = { $set: updatedData };

        const result = await applicationSubmitCollection.updateOne(
          filter,
          updateDoc
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ message: "Application not found" });
        }

        res.status(200).json({
          message: "Application updated successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error updating application:", error);
        res
          .status(500)
          .json({ message: "Internal server error", error: error.message });
      }
    });

    app.put("/user/updated-profile/:id", async (req, res) => {
      try {
        const userId = req.params.id;

        // Validate ObjectId
        let objectId;
        try {
          objectId = new ObjectId(userId);
        } catch {
          return res
            .status(400)
            .json({ success: false, message: "Invalid user ID" });
        }

        const { username, email, phone, avatar } = req.body;

        // Build update object dynamically
        const updateData = { updatedAt: new Date() };
        if (username) updateData.username = username;
        if (email) updateData.email = email;
        if (phone) updateData.phone = phone;
        if (avatar) updateData.avatar = avatar;

        // Update the user and return the updated document
        const updatedUser = await usersCollection.findOneAndUpdate(
          { _id: objectId },
          { $set: updateData },
          { returnDocument: "after" } // return the updated document
        );

        if (!updatedUser) {
          return res
            .status(404)
            .json({ success: false, message: "User not found" });
        }

        res.status(200).json({
          success: true,
          message: "Profile updated successfully",
          data: updatedUser.value,
        });
      } catch (error) {
        console.error("Error updating user profile:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    });

    // get the single data
    app.get("/admin/scholarship-package-management/:id", async (req, res) => {
      const id = req.params.id;

      try {
        const query = { _id: new ObjectId(id) };
        const result = await scholarshipPackage.findOne(query);

        if (!result) {
          return res.status(404).send({ message: "Package not found" });
        }

        res.send(result);
      } catch (error) {
        console.error("Error fetching package:", error);
        res.status(500).send({ message: "Server error" });
      }
    });

    // sholarshipe data added tha db
    app.post("/admin/scholarship-package-management", async (req, res) => {
      const scholarshipData = req.body;
      const result = await scholarshipPackage.insertOne(scholarshipData);

      res.send(result);
    });

    // scholarship all document count api
    app.get("/get-all-scholarship-document", async (req, res) => {
      try {
        const stats = await applicationSubmitCollection
          .aggregate([
            {
              $group: {
                _id: "$applicationStatus",
                count: { $sum: 1 },
              },
            },
          ])
          .toArray();

        const counts = stats.reduce((acc, curr) => {
          if (curr._id) {
            acc[curr._id.toLowerCase()] = curr.count;
          }

          return acc;
        }, {});

        const [application, packageCount, universityCount] = await Promise.all([
          applicationSubmitCollection.countDocuments(),
          scholarshipPackage.countDocuments(),
          manageUniversity.countDocuments(),
        ]);

        res.send({
          documentCount: {
            totalApprovedApplication: counts["approved"] || 0,
            totalPendingApplication: counts["pending"] || 0,
            totalRejectCount: counts["reject"] || 0,
            totalApplicationCount: application,
            totalScholarshipPackage: packageCount,
            totalUniversityPackageCount: universityCount,
          },
        });
      } catch (error) {
        res.status(500).send({ message: "Error fetching data" });
      }
    });

    // application package status update
    app.patch("/application-status-update/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const { applicationStatus } = req.body; // Frontend theke pathano status

        // ID valid ki na check kora (Optional but good practice)
        if (!ObjectId.isValid(id)) {
          return res.status(400).send({ message: "Invalid Application ID" });
        }

        const filter = { _id: new ObjectId(id) };
        const updateDoc = {
          $set: {
            applicationStatus: applicationStatus,
          },
        };

        const result = await applicationSubmitCollection.updateOne(
          filter,
          updateDoc
        );

        if (result.matchedCount === 0) {
          return res.status(404).send({ message: "Application not found" });
        }

        res.send({
          success: true,
          message: "Status updated successfully",
          result,
        });
      } catch (error) {
        console.error("Update Error:", error);
        res.status(500).send({ message: "Internal Server Error" });
      }
    });

    // delete application
    app.delete("/delete-application/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!id) {
          return res.status(400).json({ message: "Invalid ID" });
        }

        const filter = { _id: new ObjectId(id) };

        const result = await applicationSubmitCollection.deleteOne(filter);

        if (result.deletedCount === 0) {
          return res.status(404).json({ message: "Company not found" });
        }

        res.status(200).json({ message: "Company deleted successfully" });
      } catch (error) {
        console.error("Error deleting company:", error);
        res.status(500).json({ message: "Internal server error" });
      }
    });

    app.get("/get-users-documents", async (req, res) => {
      const email = req.query.email;

      const query = { createdBy: email };
      const scholarshipApplication =
        await applicationSubmitCollection.countDocuments(query);

      const [packageCount, universityCount] = await Promise.all([
        scholarshipPackage.countDocuments(),
        manageUniversity.countDocuments(),
      ]);

      res.send({
        documentCount: {
          totalApplicationCount: scholarshipApplication || 0,
          totalScholarshipPackage: packageCount,
          totalUniversityPackageCount: universityCount,
        },
      });
    });

    app.get("/get-users-tourist-documents", async (req, res) => {
      const email = req.query.email;

      const query = { createdBy: email };

      const touristApplication = await touristPackageUserBooking.countDocuments(
        query
      );

      const [touristPackageCount] = await Promise.all([
        touristPackage.countDocuments(),
      ]);

      res.send({
        documentCount: {
          totalApplicationCount: touristApplication || 0,
          totalTouristPackage: touristPackageCount,
        },
      });
    });

    app.get("/get-users-medical-documents", async(req,res)=>{
      const email = req.query.email;

      const query = {createdBy : email};

      const medicalApplication = await medicalAppointmentForm.countDocuments(query);

      const [medicalPackage, medicalCount] = await Promise.all([
        medicalPackages.countDocuments(),
        dbMedicalList.countDocuments(),
      ]);

      res.send({
        documentCount: {
          totalMedicalApplication: medicalApplication || 0,
          totalMedicalPackage: medicalPackage,
          totalMedicalList: medicalCount,
        },
      });
    });

    app.post("/tourist-package", async (req, res) => {
      const tourPackage = req.body;

      const result = await touristPackage.insertOne(tourPackage);

      res.send(result);
    });

    app.get("/tourist-package", async (req, res) => {
      const getTourPackage = await touristPackage
        .find()
        .limit(3)
        .sort({ updatedAt: -1 })
        .toArray();

      res.send(getTourPackage);
    });

    app.get("/all/tourist-package", async (req, res) => {
      const getTourPackage = await touristPackage
        .find()
        .sort({ updatedAt: -1 })
        .toArray();

      res.send(getTourPackage);
    });

    app.get("/tourist-package/details/:id", async (req, res) => {
      const id = req.params.id;

      try {
        const query = { _id: new ObjectId(id) };
        const result = await touristPackage.findOne(query);

        if (!result) {
          return res.status(404).send({ message: "Package not found" });
        }

        res.send(result);
      } catch (error) {
        console.error("Error fetching package", error);
        res.status(500).send({ message: "Server Error" });
      }
    });

    app.post("/tourist-package-booking", async (req, res) => {
      const bookingData = req.body;

      if (!bookingData) {
        return res.send("font found bookingData");
      }

      const result = await touristPackageUserBooking.insertOne(bookingData);

      if (!result) {
        res.send("Something is wrong mongodb not connected successfully");
      }
      res.send(result);
    });

    app.get("/get-tourist-booking-package", async (req, res) => {
      const allBookingData = await touristPackageUserBooking
        .find()
        .sort({ createdAt: -1 })
        .toArray();

      res.send(allBookingData);
    });

    // update tourist booking status api
    app.patch("/update-tourist-booking-status/:id", async (req, res) => {
      try {
        const id = req.params.id;

        // Make sure ID is valid
        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ message: "Invalid ID format" });
        }

        const updatedData = { ...req.body };

        delete updatedData._id;

        if (!updatedData || Object.keys(updatedData).length === 0) {
          return res.status(400).json({ message: "No fields to update" });
        }

        const filter = { _id: new ObjectId(id) };
        const updateDoc = { $set: updatedData };

        const result = await touristPackageUserBooking.updateOne(
          filter,
          updateDoc
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ message: "Appointment not found" });
        }

        res.status(200).json({
          message: "Appointment updated successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error updating appointment:", error);
        res
          .status(500)
          .json({ message: "Internal server error", error: error.message });
      }
    });

    // update tourist packages
    app.patch("/update-tourist-package/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ message: "Invalid ID format" });
        }

        const updatedData = { ...req.body };
        delete updatedData._id;

        if (!updatedData || Object.keys(updatedData).length === 0) {
          return res.status(400).json({ message: "No fields to update" });
        }

        const filter = { _id: new ObjectId(id) };
        const updateDoc = { $set: updatedData };

        const result = await touristPackage.updateOne(filter, updateDoc);

        if (result.matchedCount === 0) {
          return res.status(404).json({ message: "Package not found" });
        }

        res.status(200).json({
          message: "Package updated successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error updating package:", error);
        res.status(500).json({
          message: "Internal server error",
          error: error.message,
        });
      }
    });

    app.delete("/delete-tourist-package/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ message: "Invalid ID format" });
        }

        const result = await touristPackage.deleteOne({
          _id: new ObjectId(id),
        });

        if (result.deletedCount === 0) {
          return res.status(404).json({ message: "Appointment not found" });
        }

        res.status(200).json({
          message: "Appointment deleted successfully",
          deletedId: id,
        });
      } catch (error) {
        console.error("Error deleting appointment:", error);
        res.status(500).json({
          message: "Internal server error",
          error: error.message,
        });
      }
    });

    app.delete("/delete-tourist-booking/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ message: "Invalid ID format" });
        }

        const result = await touristPackageUserBooking.deleteOne({
          _id: new ObjectId(id),
        });

        if (result.deletedCount === 0) {
          return res.status(404).json({ message: "Appointment not found" });
        }

        res.status(200).json({
          message: "Appointment deleted successfully",
          deletedId: id,
        });
      } catch (error) {
        console.error("Error deleting appointment:", error);
        res.status(500).json({
          message: "Internal server error",
          error: error.message,
        });
      }
    });

    app.get("/get-user-booked-data", async (req, res) => {
      const email = req.query.email;

      if (!email) {
        return res.status(500).send({ message: "Query not found" });
      }

      const query = { email: email };

      const userApplication = await touristPackageUserBooking
        .find(query)
        .toArray();

      if (!userApplication) {
        return res.status(404).send({ message: "User application not found" });
      }

      res.send(userApplication);
    });

    // tourist all data count

    app.get("/get-all-tourist-document", async (req, res) => {
      try {
        // Application-er status anujayi group count
        const stats = await touristPackageUserBooking
          .aggregate([
            {
              $group: {
                _id: "$applicationStatus",
                count: { $sum: 1 },
              },
            },
          ])
          .toArray();

        const counts = stats.reduce((acc, curr) => {
          if (curr._id) {
            acc[curr._id.toLowerCase()] = curr.count;
          }

          return acc;
        }, {});

        // Bakki count gulo Promise.all diye ekbare kora
        const [application, touristPackageCount] = await Promise.all([
          touristPackageUserBooking.countDocuments(),
          touristPackage.countDocuments(),
        ]);

        res.send({
          documentCount: {
            totalApprovedApplication: counts["approved"] || 0,
            totalPendingApplication: counts["pending"] || 0,
            totalRejectCount: counts["reject"] || 0,
            totalTouristPackageBookings: application,
            totalTouristPackage: touristPackageCount,
          },
        });
      } catch (error) {
        res.status(500).send({ message: "Error fetching data" });
      }
    });

    // application submit on applicationSubmit collections

    app.post(
      "/student-home-page/student-package-offer/user-application-form",
      async (req, res) => {
        const applicationFormData = req.body;
        if (!applicationFormData) {
          res.send("Data not found");
        }
        const result = await applicationSubmitCollection.insertOne(
          applicationFormData
        );

        if (!result) {
          res.send("Something is wrong mongodb not connected successfully");
        }

        res.send(result);
      }
    );

    app.post("/mange-university/admin", async (req, res) => {
      const universityData = req.body;

      if (!universityData) {
        res.send("Data not found");
      }
      const result = await manageUniversity.insertOne(universityData);

      if (!result) {
        res.send("Something is wrong!! Database not connected successfully");
      }

      res.send(result);
    });

    // medical apis

    app.post("/medical-package", async (req, res) => {
      const medicalPackage = req.body;

      if (!medicalPackage) {
        return res.send("Data not found");
      }

      const result = await medicalPackages.insertOne(medicalPackage);

      if (!result) {
        return res.status(404).send({
          message: "Something is wrong!! Database not connected successfully",
        });
      }

      res.send(result);
    });

    app.post("/medical-list", async (req, res) => {
      const medicalList = req.body;

      if (!medicalList) {
        return res.send("Data not found");
      }

      const result = await dbMedicalList.insertOne(medicalList);

      if (!result) {
        return res.status(404).send({
          message: "Something is wong !! Database not connected right now",
        });
      }

      res.send(result);
    });

    app.post("/medical_appointment_form", async (req, res) => {
      const formData = req.body;

      if (!formData) {
        return res.send("Data not found");
      }
      const result = await medicalAppointmentForm.insertOne(formData);
      if (!result) {
        return res
          .status(404)
          .send({ message: "Something is wong!! form data not inserted" });
      }

      res.send(result);
    });

    app.get("/get-medical-appointment-form", async (req, res) => {
      const email = req.query.email;
      if (!email) {
        return res.status(500).send({ message: "Email is not exit" });
      }
      const query = { createdBy: email };

      const appointmentForm = await medicalAppointmentForm
        .find(query)
        .toArray();

      if (appointmentForm.length === 0) {
        return res
          .status(404)
          .send({ message: "Something is wrong!! Server is not connected" });
      }

      res.send(appointmentForm);
    });

    app.get("/get-medical-all-appointment-forms", async (req, res) => {
      const allAppointmentForm = await medicalAppointmentForm
        .find()
        .sort({ createdAt: -1 })
        .toArray();
      if (allAppointmentForm.length === 0) {
        return res
          .status(404)
          .send({ message: "Something is wrong!! Server is not connected" });
      }
      res.send(allAppointmentForm);
    });

    app.patch("/update_medical_appointment_form/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const updatedData = { ...req.body };

        delete updatedData._id;

        if (!updatedData || Object.keys(updatedData).length === 0) {
          return res.status(400).json({ message: "No fields to update" });
        }

        const filter = { _id: new ObjectId(id) };
        const updateDoc = { $set: updatedData };

        const result = await medicalAppointmentForm.updateOne(
          filter,
          updateDoc
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ message: "Application not found" });
        }

        res.status(200).json({
          message: "Application updated successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error updating application:", error);
        res
          .status(500)
          .json({ message: "Internal server error", error: error.message });
      }
    });

    // get api
    app.get("/get-medical-package", async (req, res) => {
      const homePackage = await medicalPackages
        .find()
        .sort({ createdAt: -1 })
        .limit(3)
        .toArray();

      if (homePackage.length === 0) {
        return res.status(404).send("Data not found");
      }

      res.send(homePackage);
    });

    app.get("/get-medical-all-package", async (req, res) => {
      const allPackages = await medicalPackages
        .find()
        .sort({ createdAt: -1 })
        .toArray();

      if (allPackages.length === 0) {
        return res.status(404).send("Data not found");
      }

      res.send(allPackages);
    });

    app.get("/get-medical-package-details/:id", async (req, res) => {
      const id = req.params.id;
      try {
        const query = { _id: new ObjectId(id) };
        const result = await medicalPackages.findOne(query);

        if (!result) {
          return res.status(404).send({ message: "Package not found" });
        }
        res.send(result);
      } catch (err) {
        console.error("error fetching package", error);
        res.status(500).send({ message: "server error" });
      }
    });

    app.get("/get-medical-list", async (req, res) => {
      const medicalList = await dbMedicalList
        .find()
        .sort({ createdAt: -1 })
        .limit(3)
        .toArray();

      if (medicalList.length === 0) {
        return res.send(404).send("Data not found");
      }

      res.send(medicalList);
    });

    app.get("/get-all-medical-list", async (req, res) => {
      const allMedicalData = await dbMedicalList
        .find()
        .sort({ createdAt: -1 })
        .toArray();

      if (allMedicalData.length === 0) {
        return res.status(404).send("Data not found");
      }

      res.send(allMedicalData);
    });

    app.get("/get-medical-details/:id", async (req, res) => {
      const id = req.params.id;

      try {
        const query = { _id: new ObjectId(id) };
        const result = await dbMedicalList.findOne(query);

        if (!result) {
          return res.status(404).send({ message: "Package not found" });
        }

        res.send(result);
      } catch (error) {
        console.error("error fetching package", error);
        res.status(500).send({ message: "server error" });
      }
    });

    // created document count api for medical admin dashboard

    app.get("/get-all-medical-document", async (req, res) => {
      try {
        // Application-er status anujayi group count
        const stats = await medicalAppointmentForm
          .aggregate([
            {
              $group: {
                _id: "$appointmentStatus",
                count: { $sum: 1 },
              },
            },
          ])
          .toArray();

        const counts = stats.reduce((acc, curr) => {
          if (curr._id) {
            acc[curr._id.toLowerCase()] = curr.count;
          }

          return acc;
        }, {});

        // Bakki count gulo Promise.all diye ekbare kora
        const [Appointment, medicalPackage, medicalList] = await Promise.all([
          medicalAppointmentForm.countDocuments(),
          medicalPackages.countDocuments(),
          dbMedicalList.countDocuments(),
        ]);

        res.send({
          documentCount: {
            totalApprovedApplication: counts["approved"] || 0,
            totalPendingApplication: counts["pending"] || 0,
            totalRejectCount: counts["reject"] || 0,
            totalMedicalAppointmentForm: Appointment,
            totalMedicalPackages: medicalPackage,
            totalMedicalList: medicalList,
          },
        });
      } catch (error) {
        res.status(500).send({ message: "Error fetching data" });
      }
    });

    // update status api
    app.patch("/update-medical-appointments-status/:id", async (req, res) => {
      try {
        const id = req.params.id;

        // Make sure ID is valid
        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ message: "Invalid ID format" });
        }

        const updatedData = { ...req.body };

        delete updatedData._id;

        if (!updatedData || Object.keys(updatedData).length === 0) {
          return res.status(400).json({ message: "No fields to update" });
        }

        const filter = { _id: new ObjectId(id) };
        const updateDoc = { $set: updatedData };

        const result = await medicalAppointmentForm.updateOne(
          filter,
          updateDoc
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ message: "Appointment not found" });
        }

        res.status(200).json({
          message: "Appointment updated successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error updating appointment:", error);
        res
          .status(500)
          .json({ message: "Internal server error", error: error.message });
      }
    });

    app.delete("/delete-medical-appointments/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ message: "Invalid ID format" });
        }

        const result = await medicalAppointmentForm.deleteOne({
          _id: new ObjectId(id),
        });

        if (result.deletedCount === 0) {
          return res.status(404).json({ message: "Appointment not found" });
        }

        res.status(200).json({
          message: "Appointment deleted successfully",
          deletedId: id,
        });
      } catch (error) {
        console.error("Error deleting appointment:", error);
        res.status(500).json({
          message: "Internal server error",
          error: error.message,
        });
      }
    });

    app.post("/add-company", async (req, res) => {
      const companyData = req.body;

      if (!companyData) {
        return res.status(500).send({ message: "Data not found" });
      }

      const result = await dbCompany.insertOne(companyData);

      if (!result) {
        return res
          .status(404)
          .send("Data not inserted!! Maybe db not connected yet!!");
      }

      res.send(result);
    });

    app.get("/home-page-company", async (req, res) => {
      const homePageCompany = await dbCompany
        .find()
        .sort({ createdAt: -1 })
        .limit(3)
        .toArray();

      if (homePageCompany.length === 0) {
        return res.status(404).send("Data not found");
      }

      res.send(homePageCompany);
    });
    app.get("/all-company", async (req, res) => {
      const allCompany = await dbCompany
        .find()
        .sort({ createdAt: -1 })
        .toArray();

      if (allCompany.length === 0) {
        return res.status(404).send("Data not found");
      }

      res.send(allCompany);
    });

    app.get("/get-company/:id", async (req, res) => {
      const id = req.params.id;

      if (!id) return res.status(500).send("Id not found");

      try {
        const query = { _id: new ObjectId(id) };

        const result = await dbCompany.findOne(query);

        if (!result) {
          return res.status(404).send({ message: "Company Package not found" });
        }
        res.send(result);
      } catch (err) {
        console.error({ message: `find error ${err}` });
      }
    });

    app.delete("/delete-company/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!id) {
          return res.status(400).json({ message: "Invalid ID" });
        }

        const filter = { _id: new ObjectId(id) };

        const result = await dbCompany.deleteOne(filter);

        if (result.deletedCount === 0) {
          return res.status(404).json({ message: "Company not found" });
        }

        res.status(200).json({ message: "Company deleted successfully" });
      } catch (error) {
        console.error("Error deleting company:", error);
        res.status(500).json({ message: "Internal server error" });
      }
    });

    app.post("/business-submit-form", async (req, res) => {
      const formData = req.body;

      const result = await businessApplicationForm.insertOne(formData);

      if (!result) {
        return res.status(404).send({ message: "Data not inserted" });
      }

      res.send(result);
    });

    app.get("/get-user-application", async (req, res) => {
      const email = req.query.email;

      if (!email) {
        return res.status(500).send({ message: "email is require" });
      }

      const query = { createdBy: email };

      const result = await businessApplicationForm
        .find(query)
        .sort({ createdAt: -1 })
        .toArray();

      if (result.length === 0) {
        return res
          .status(404)
          .send({ message: "Data not submit yet!! try again" });
      }

      res.send(result);
    });

    app.get("/get-business-all-applications", async (req, res) => {
      const result = await businessApplicationForm
        .find()
        .sort({ createdAt: -1 })
        .toArray();
      if (result.length === 0) {
        return res.status(400).send({ message: "Data not found yet!" });
      }
      res.send(result);
    });

    // approved api
    app.patch("/approve-business-application/:id", async (req, res) => {
      try {
        const id = req.params.id;

        const result = await businessApplicationForm.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              applicationStatus: "approved",
              updatedAt: new Date(),
            },
          }
        );

        if (result.modifiedCount === 0) {
          return res.status(404).json({ message: "Applicant not found" });
        }

        res.json({ message: "Application approved" });
      } catch (err) {
        res.status(500).json({ message: "Internal Server Error" });
      }
    });

    // reject api
    app.patch("/reject-business-application/:id", async (req, res) => {
      try {
        const id = req.params.id;

        const result = await businessApplicationForm.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              applicationStatus: "rejected",
              updatedAt: new Date(),
            },
          }
        );

        if (result.modifiedCount === 0) {
          return res.status(404).json({ message: "Applicant not found" });
        }

        res.json({ message: "Application rejected" });
      } catch (err) {
        res.status(500).json({ message: "Internal Server Error" });
      }
    });

    app.patch("/update-business-form/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const updatedData = { ...req.body };

        delete updatedData._id;

        if (!updatedData || Object.keys(updatedData).length === 0) {
          return res.status(400).json({ message: "No fields to update" });
        }

        const filter = { _id: new ObjectId(id) };
        const updateDoc = { $set: updatedData };

        const result = await businessApplicationForm.updateOne(
          filter,
          updateDoc
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ message: "Application not found" });
        }

        res.status(200).json({
          message: "Application updated Successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (err) {
        res
          .status(500)
          .json({ message: "Internal server error", err: err.message });
      }
    });

    app.get("/get-form-data", async (req, res) => {
      try {
        const { country, visaType } = req.query;

        if (!country || !visaType) {
          return res
            .status(400)
            .json({ error: "country and visaType required" });
        }

        const form = await formDataDB.findOne({});

        if (!form) {
          return res.status(404).json({ error: "Form not found" });
        }

        // extract specific field
        const matched = form.formData.find(
          (item) =>
            item.country.toLowerCase() === country.toLowerCase() &&
            item.visaType.toLowerCase() === visaType.toLowerCase()
        );

        if (!matched) {
          return res.status(404).json({ error: "Data not found" });
        }

        return res.json(matched);
      } catch (err) {
        res.status(500).json({ error: "Server error" });
      }
    });

    app.post("/submit-visa-application", async (req, res) => {
      const visaApplicationData = req.body;
      if (!visaApplicationData) {
        return res.status(400).send({ message: "Data not found" });
      }
      const result = await visa_application_form.insertOne(visaApplicationData);

      if (!result) {
        return res.status(404).send({ message: "Data not inserted" });
      }
      res.send(result);
    });

    // get all visa application
    app.get("/get-all-visa-application", async (req, res) => {
      const allVisaApplication = await visa_application_form
        .find()
        .sort({ createdAt: -1 })
        .toArray();
      if (allVisaApplication.length === 0) {
        return res.status(404).send({ message: "Data not found" });
      }
      res.send(allVisaApplication);
    });

    app.get("/get-file-data", async (req, res) => {
      try {
        const { country, visaType } = req.query;

        if (!country || !visaType) {
          return res
            .status(400)
            .json({ error: "country and visaType required" });
        }

        const file = await fileDataDB.findOne();

        if (!file || !file.fileData) {
          return res.status(404).json({
            success: false,
            message: "Data not found",
          });
        }

        const matched = file.fileData.find(
          (item) =>
            item.country.toLowerCase() === country.toLowerCase() &&
            item.visaType.toLowerCase() === visaType.toLowerCase()
        );

        if (!matched) {
          return res.status(404).json({
            success: false,
            message: "Not matched data found",
          });
        }

        res.send(matched);
      } catch (error) {
        res.status(500).json({ error: "server error" });
      }
    });

    app.get("/mange-university/admin", async (req, res) => {
      const managedUniversityData = await manageUniversity.find().toArray();
      res.send(managedUniversityData);
    });

    app.get(`/manage-university/details/:id`, async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };

      const result = await manageUniversity.findOne(query);

      if (!result) return res.send("Data not found");

      res.send(result);
    });

    // application collection get api
    app.get("/admin/manage-application", async (req, res) => {
      const allApplicationData = await applicationSubmitCollection
        .find()
        .toArray();
      res.send(allApplicationData);
    });

    app.post("/submit-business-deal", async (req, res) => {
      const businessDealData = req.body;

      if (!businessDealData) {
        return res.status(400).send("Data not't found");
      }

      const result = await dbBusinessDeal.insertOne(businessDealData);

      if (!result) {
        return res
          .status(404)
          .send({ message: "Data not inserted!! Something was wrong" });
      }

      res.send(result);
    });

    app.get("/get-business-deal", async (req, res) => {
      const result = await dbBusinessDeal
        .find()
        .sort({ createdAt: -1 })
        .toArray();
      if (result.length === 0) {
        return res.status(404).send({ message: "Data not found in the db" });
      }

      res.send(result);
    });

    // get user all business info
    app.get("/get-business-user-dashboard-data", async (req, res) => {
      try {
        const email = req.query.email;

        if (!email) {
          return res.status(400).send({ message: "email is required" });
        }

        const query = { createdBy: email };

        const applicationCount = await businessApplicationForm.countDocuments(
          query
        );

        const dealCount = await dbBusinessDeal.countDocuments(query);

        const latestApplications = await businessApplicationForm
          .find(query)
          .sort({ createdAt: -1 })
          .toArray();

        const latestDeals = await dbBusinessDeal
          .find(query)
          .sort({ createdAt: -1 })
          .toArray();

        res.send({
          dashboard: {
            totalApplications: applicationCount,
            totalDeals: dealCount,
            latestApplications,
            latestDeals,
          },
        });
      } catch (error) {
        console.error(error);
        res.status(500).send({ error: "Server error" });
      }
    });

    // admin all business data
    app.get("/get-all-admin-business-documents", async (req, res) => {
      try {
        const totalApplicationCount =
          await businessApplicationForm.countDocuments();

        const totalBusinessDealCount = await dbBusinessDeal.countDocuments();

        const totalBusinessPackage = await dbBusinessPackage.countDocuments();
        const totalCompany = await dbCompany.countDocuments();

        res.send({
          adminDashboard: {
            applicationCount: totalApplicationCount,
            businessDeal: totalBusinessDealCount,
            businessPackage: totalBusinessPackage,
            company: totalCompany,
          },
        });
      } catch (error) {
        console.error(error);
        res.status(500).send({ error: "Server error" });
      }
    });

    // get user business deal
    app.get("/get-user-business-deal", async (req, res) => {
      const email = req.query.email;

      if (!email) {
        return res.status(500).send({ message: "email is require" });
      }

      const query = { createdBy: email };

      const result = await dbBusinessDeal
        .find(query)
        .sort({ createdAt: -1 })
        .toArray();

      if (result.length === 0) {
        return res
          .status(404)
          .send({ message: "Data not submit yet!! try again" });
      }

      res.send(result);
    });

    app.post("/post-business-package", async (req, res) => {
      const packageData = req.body;
      if (!packageData) {
        return res.status(400).send({ message: "Package Data not found" });
      }

      const result = await dbBusinessPackage.insertOne(packageData);

      if (!result) {
        return res
          .status(404)
          .send({ message: "Db not connected!! Try again" });
      }

      res.send(result);
    });

    app.get("/get-all-business-package", async (req, res) => {
      const allPackage = await dbBusinessPackage
        .find()
        .sort({ createdAt: -1 })
        .toArray();
      if (allPackage.length === 0) {
        return res.status(404).send({ message: "Package not found" });
      }

      res.send(allPackage);
    });

    app.get("/get-homepage-business-package", async (req, res) => {
      const query = { packageStatus: "active" };
      const packages = await dbBusinessPackage
        .find(query)
        .limit(3)
        .sort({ createdAt: -1 })
        .toArray();
      if (packages.length === 0) {
        return res.status(404).send({
          message: "Database not connected right now! try again letter",
        });
      }

      res.send(packages);
    });

    app.get("/get-business-packages", async (req, res) => {
      const query = { packageStatus: "active" };
      const packages = await dbBusinessPackage
        .find(query)
        .sort({ createdAt: -1 })
        .toArray();
      if (packages.length === 0) {
        return res.status(404).send({
          message: "Database not connected right now! try again letter",
        });
      }

      res.send(packages);
    });

    app.get("/get-business-details/:id", async (req, res) => {
      const id = req.params.id;

      if (!id) return res.status(500).send("Id not found");

      try {
        const query = { _id: new ObjectId(id) };

        const result = await dbBusinessPackage.findOne(query);

        if (!result) {
          return res.status(404).send({ message: "Company Package not found" });
        }
        res.send(result);
      } catch (err) {
        console.error({ message: `find error ${err}` });
        res.send({ message: `find error ${err}` });
      }
    });

    // PATCH: Toggle Package Status
    app.patch("/toggle-business-package-status/:id", async (req, res) => {
      try {
        const id = req.params.id;

        // Get current package
        const current = await dbBusinessPackage.findOne({
          _id: new ObjectId(id),
        });

        if (!current) {
          return res.status(404).json({ message: "Package not found" });
        }

        // **TOGGLE LOGIC CORRECTION:** Use current.packageStatus
        const newStatus =
          current.packageStatus === "active" ? "deactivate" : "active";

        const result = await dbBusinessPackage.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              packageStatus: newStatus,
              updatedAt: new Date(),
            },
          }
        );

        if (result.modifiedCount === 0) {
          return res.status(400).json({ message: "No changes applied" });
        }

        res.json({
          message: `Status updated to ${newStatus}`,
          newStatus,
        });
      } catch (err) {
        res.status(500).json({ message: "Internal Server Error" });
      }
    });

    // approved business deal
    app.patch("/approve-business-deal/:id", async (req, res) => {
      try {
        const id = req.params.id;

        const result = await dbBusinessDeal.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              applicationStatus: "approved",
              updatedAt: new Date(),
            },
          }
        );

        if (result.modifiedCount === 0) {
          return res.status(404).json({ message: "Applicant not found" });
        }

        res.json({ message: "Application approved" });
      } catch (err) {
        res.status(500).json({ message: "Internal Server Error" });
      }
    });

    // reject business deal
    app.patch("/reject-business-deal/:id", async (req, res) => {
      try {
        const id = req.params.id;

        const result = await dbBusinessDeal.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              applicationStatus: "rejected",
              updatedAt: new Date(),
            },
          }
        );

        if (result.modifiedCount === 0) {
          return res.status(404).json({ message: "Applicant not found" });
        }

        res.json({ message: "Application rejected" });
      } catch (err) {
        res.status(500).json({ message: "Internal Server Error" });
      }
    });

    app.delete("/delete-deal/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!id) {
          return res.status(400).json({ message: "Invalid ID" });
        }

        const filter = { _id: new ObjectId(id) };

        const result = await dbBusinessDeal.deleteOne(filter);

        if (result.deletedCount === 0) {
          return res.status(404).json({ message: "Company not found" });
        }

        res.status(200).json({ message: "Company deleted successfully" });
      } catch (error) {
        console.error("Error deleting company:", error);
        res.status(500).json({ message: "Internal server error" });
      }
    });

    // b2b partner
    app.post("/b2b-application-submit", async (req, res) => {
      const data = req.body;
      if (!data) {
        return res.status(500).send("Data not inserted");
      }

      const result = await dbB2bPartner.insertOne(data);

      if (!result) {
        return res.status(404).send("Server not connected");
      }

      res.send(result);
    });

    app.get("/get-b2b-application", async (req, res) => {
      const data = await dbB2bPartner.find().sort({ createdAt: -1 }).toArray();

      if (data.length === 0) {
        return res.status(404).send({ message: "data not found in the db" });
      }

      res.send(data);
    });

    app.get("/get-b2b-scholarship-package", async (req, res) => {
      const query = { forB2BUser: true };

      const b2bPackage = await scholarshipPackage
        .find(query)
        .sort({ createdAt: -1 })
        .toArray();

      if (b2bPackage.length === 0) {
        return res.status(404).send({ message: "Data not found in the db" });
      }

      res.send(b2bPackage);
    });
    app.get("/get-b2b-tourist-package", async (req, res) => {
      const query = { forB2BUser: true };

      const b2bPackage = await touristPackage
        .find(query)
        .sort({ createdAt: -1 })
        .toArray();

      if (b2bPackage.length === 0) {
        return res.status(404).send({ message: "Data not found in the db" });
      }

      res.send(b2bPackage);
    });

    app.get("/b2b-documents-count", async (req, res) => {
      try {
        const query = { forB2BUser: true };

        const b2bScholarshipPackage = await scholarshipPackage.countDocuments(
          query
        );

        const b2bTouristPackage = await touristPackage.countDocuments(query);
        res.send({
          dashboard: {
            b2bScholarshipPackage: b2bScholarshipPackage,
            b2bTouristPackage: b2bTouristPackage,
          },
        });
      } catch (error) {
        console.error(error);
        res.status(500).send({ error: "Server error" });
      }
    });

    // update b2b status
    app.patch("/b2b-status/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const { applicationStatus } = req.body;

        // Validate Mongo ID
        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ message: "Invalid ID" });
        }

        // Validate status value
        const allowedStatus = ["pending", "approved", "rejected"];
        if (!allowedStatus.includes(applicationStatus)) {
          return res.status(400).json({ message: "Invalid status value" });
        }

        const result = await dbB2bPartner.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              applicationStatus,
              statusUpdatedAt: new Date(),
            },
          }
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ message: "Application not found" });
        }

        res.status(200).json({
          message: "Status updated successfully",
          applicationStatus,
          statusUpdatedAt: new Date(),
        });
      } catch (error) {
        console.error("Error updating status:", error);
        res.status(500).json({ message: "Internal server error" });
      }
    });

    app.delete("/delete-d2b-application/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ message: "Invalid ID format" });
        }

        const result = await dbB2bPartner.deleteOne({
          _id: new ObjectId(id),
        });

        if (result.deletedCount === 0) {
          return res.status(404).json({ message: "Appointment not found" });
        }

        res.status(200).json({
          message: "Appointment deleted successfully",
          deletedId: id,
        });
      } catch (error) {
        console.error("Error deleting appointment:", error);
        res.status(500).json({
          message: "Internal server error",
          error: error.message,
        });
      }
    });

    app.get("/b2b-user", async (req, res) => {
      const users = await dbB2BUser.find().sort({ createdAt: -1 }).toArray();
      if (users.length === 0) {
        return res.status(404).send("No User found");
      }

      res.send(users);
    });
  } catch (err) {
    console.error("MongoDB connection failed:", err);
  }
}

run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Server running successfully 🚀");
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
