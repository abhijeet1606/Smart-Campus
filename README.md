# Smart Campus – Cloud-Based Student Complaint & Feedback Management System

Smart Campus is a web-based complaint and feedback management system designed to simplify communication between students and college administration.

Students can register, submit complaints with supporting images, track complaint status and provide feedback. Administrators can manage complaints, update their status and access submitted attachments through a centralized dashboard.

The application integrates AWS cloud services for database management, secure file storage and automated email notifications.

## Features

### Student Portal
- Student registration and login.
- Personalized student dashboard.
- Submit complaints with category, priority, subject and description.
- Upload supporting images with complaints.
- View and track submitted complaints.
- Securely access complaint attachments.
- Submit feedback.

### Admin Portal
- Administrator login.
- Centralized complaint management dashboard.
- View submitted complaints and their details.
- Update complaint status.
- Secure access to complaint attachments.
- View student feedback.

### AWS Cloud Integration
- **Amazon DynamoDB:** Stores student, complaint and feedback records.
- **Amazon S3:** Stores complaint images in a private bucket.
- **Amazon SNS:** Sends automated email notifications for new complaints, complaint status updates and new feedback.
- **AWS IAM:** Controls permissions for accessing AWS resources.
- **Pre-signed URLs:** Provide temporary access to private S3 attachments for five minutes.

## Technology Stack

| Technology | Purpose |
|---|---|
| HTML | Frontend structure |
| CSS | User interface styling |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | REST API development |
| Amazon DynamoDB | NoSQL database |
| Amazon S3 | Image storage |
| Amazon SNS | Email notifications |
| AWS IAM | Access management |
| Multer | File upload handling |
| JWT | Authentication |

## System Architecture

```text
       Student / Administrator
                 |
          Frontend Interface
          HTML, CSS, JavaScript
                 |
          Node.js + Express
                 |
        +--------+--------+
        |        |        |
     DynamoDB    S3       SNS
     Database  Storage Notifications
```

## Application Workflow

1. Students register or log in.
2. Students submit complaints through the student portal.
3. The backend validates the complaint information.
4. Complaint records are stored in Amazon DynamoDB.
5. Supporting images are uploaded to a private Amazon S3 bucket.
6. Amazon SNS sends an email notification about the new complaint.
7. Administrators review complaints and update their status.
8. SNS sends an email notification when a complaint status changes.
9. Students can track the updated status through their dashboard.
10. Students submit feedback, which is stored in DynamoDB and triggers an SNS notification.
11. Authorized users can access attachments using temporary pre-signed URLs.

## Database Design

The application uses three Amazon DynamoDB tables.

| Table | Partition Key | Purpose |
|---|---|---|
| SmartCampusUsers | email (String) | Stores user information |
| SmartCampusComplaints | complaintId (String) | Stores complaint records |
| SmartCampusFeedback | feedbackId (String) | Stores feedback records |

A Global Secondary Index named `userId-createdAt-index` is configured on the complaints table to retrieve complaints belonging to individual students.

## Amazon S3 Integration

- Complaint images are uploaded to a private S3 bucket.
- Attachment metadata is stored in DynamoDB.
- The bucket's public access is blocked.
- Attachments are accessed through temporary pre-signed URLs.
- Pre-signed URLs expire after five minutes.
- Students can access their own attachments, while administrators can access complaint attachments.
- Image uploads are restricted to image files with a maximum size of 1 MB.

## Amazon SNS Notifications

Amazon Simple Notification Service (SNS) is integrated to send email notifications for three events:

1. **New Complaint:** An email notification is sent when a student submits a new complaint.
2. **Status Update:** An email notification is sent when an administrator changes a complaint's status.
3. **New Feedback:** An email notification is sent when a student submits feedback.

The application publishes notifications to a configured SNS topic. Confirmed email subscribers receive the published messages.

Notification failures are logged by the backend and do not undo feedback or complaint records that have already been saved in DynamoDB.

## Security Implementation

- Password hashing.
- JWT-based authentication.
- Role-based access control.
- Private S3 bucket with public access blocked.
- IAM permissions for AWS resource access.
- Temporary pre-signed URLs for attachment access.
- Image-only upload validation.
- Maximum attachment size of 1 MB.
- Environment variables for application configuration.

## Project Structure

```text
Smart-Campus/
│
├── backend/
│   ├── src/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── db.js
│   │   └── notifications.js
│   ├── uploads/
│   ├── data/
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── css/
│   ├── js/
│   ├── index.html
│   ├── register.html
│   ├── student-dashboard.html
│   ├── submit-complaint.html
│   ├── my-complaints.html
│   ├── admin-login.html
│   ├── admin-dashboard.html
│   └── feedback.html
│
├── .gitignore
├── README.md
├── package.json
└── package-lock.json
```

## Installation and Setup

### Prerequisites
- Node.js and npm.
- AWS account.
- AWS CLI.
- Configured AWS credentials.
- Required DynamoDB tables and Global Secondary Index.
- Configured S3 bucket and SNS topic.

### 1. Clone the repository

```bash
git clone https://github.com/abhijeet1606/Smart-Campus.git
cd Smart-Campus
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure environment variables

Create a `.env` file inside the backend folder using `.env.example` as a reference.

Configure the required values:

```env
PORT=3000
AWS_REGION=ap-south-1
USERS_TABLE=SmartCampusUsers
COMPLAINTS_TABLE=SmartCampusComplaints
FEEDBACK_TABLE=SmartCampusFeedback
SNS_TOPIC_ARN=YOUR_SNS_TOPIC_ARN
COMPLAINTS_USER_INDEX=userId-createdAt-index
JWT_SECRET=YOUR_PRIVATE_JWT_SECRET
ADMIN_EMAIL=YOUR_ADMIN_EMAIL
ADMIN_PASSWORD=YOUR_ADMIN_PASSWORD
S3_BUCKET=YOUR_S3_BUCKET_NAME
```

Configure AWS credentials using the AWS CLI or an appropriate IAM role.

**Important:** Never upload your actual `.env` file, AWS access keys or secret credentials to GitHub.

### 4. Start the application

From the backend directory:

```bash
npm start
```

Open the application at:

http://localhost:3000

Admin login:

http://localhost:3000/admin-login.html

The Express server serves the frontend and backend API together. Live Server is not required.

## Testing the Application

1. Register a student account.
2. Log in to the student portal.
3. Submit a complaint with an image.
4. Check the complaint under My Complaints.
5. Log in through the admin portal.
6. Update the complaint status.
7. Return to the student portal and verify the updated status.
8. Test secure attachment access.
9. Submit feedback.
10. Verify the corresponding records in DynamoDB, the uploaded image in S3 and SNS notification emails.

## Deployment Status

The Node.js and Express backend currently runs locally, while Amazon DynamoDB, Amazon S3 and Amazon SNS are integrated as AWS-hosted services.

The project demonstrates practical cloud integration but is not yet fully deployed as a public cloud-hosted web application.

## Future Enhancements

- Deploy the backend on AWS.
- AI-based complaint classification.
- Complaint analytics and visualization.
- Advanced complaint search and filtering.
- Complaint status history.
- Password recovery.
- Mobile application support.
- Multi-department and multi-campus support.

## Learning Outcomes

Through this project, I gained practical experience in:

- Full-stack web development.
- REST API development.
- AWS cloud service integration.
- NoSQL database design and management.
- Secure file storage.
- Authentication and authorization.
- Event-based email notifications.
- Application testing and debugging.

## Author

**Abhijeet Thakur**

B.Tech – Cloud Computing Project

GitHub: https://github.com/abhijeet1606

---

*Developed as an academic project to demonstrate the practical application of cloud computing technologies in campus complaint and feedback management.*