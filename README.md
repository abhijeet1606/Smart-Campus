# Smart Campus — DynamoDB version

This version keeps the existing HTML/CSS/JavaScript frontend and Express API, but replaces the local JSON database with Amazon DynamoDB.

## AWS resources expected

Region: `ap-south-1` (Mumbai)

| Table | Partition key | Index |
|---|---|---|
| `SmartCampusUsers` | `email` (String) | — |
| `SmartCampusComplaints` | `complaintId` (String) | `userId-createdAt-index` (`userId` HASH, `createdAt` RANGE) |
| `SmartCampusFeedback` | `feedbackId` (String) | — |

The backend expects these exact names and key definitions. The complaints index must be `ACTIVE` before students load their complaint history.

## 1. Verify AWS CLI credentials

Open Command Prompt and run:

```cmd
aws sts get-caller-identity
```

The Node.js AWS SDK uses the standard AWS credential provider chain and reads the credentials configured by `aws configure`. Do not put AWS access keys in frontend files, `.env`, source code, or this ZIP. Do not use root-account access keys.

## 2. Configure the backend

Open the `backend` folder in VS Code. In the backend terminal run:

```cmd
copy .env.example .env
```

Open `backend/.env` and set a private, long `JWT_SECRET` and a new `ADMIN_PASSWORD`. Keep `AWS_REGION=ap-south-1` and the table/index names as shown unless you deliberately created different names.

Example `.env` settings:

```env
PORT=3000
AWS_REGION=ap-south-1
USERS_TABLE=SmartCampusUsers
COMPLAINTS_TABLE=SmartCampusComplaints
FEEDBACK_TABLE=SmartCampusFeedback
COMPLAINTS_USER_INDEX=userId-createdAt-index
SNS_TOPIC_ARN=arn:aws:sns:ap-south-1:YOUR_ACCOUNT_ID:SmartCampusNotifications
JWT_SECRET=replace-with-a-long-random-secret
ADMIN_EMAIL=admin@smartcampus.demo
ADMIN_PASSWORD=replace-with-your-own-admin-password
```

Do not share your `.env` file. It contains your application secrets (but should not contain AWS keys).

## 3. Install dependencies and start

In the VS Code terminal, make sure the current directory is `Smart-Campus/backend`, then run:

```cmd
npm install
npm start
```

Open `http://localhost:3000` in your browser. Do not use Live Server; Express serves the frontend and API together.

## 4. Test the application

1. Register a new student account.
2. Log in as that student.
3. Submit a complaint, optionally attaching an image.
4. Open My Complaints and confirm the new complaint appears.
5. Open the admin login page and log in with the credentials set in `.env`.
6. Change the complaint status in the admin dashboard.
7. Return to the student account and confirm the updated status.
8. Submit feedback and check it in the admin dashboard.
9. Confirm that the subscribed email receives SNS notifications for new complaints, status changes, and new feedback.

Admin login URL: `http://localhost:3000/admin-login.html`.

## 5. Verify records with AWS CLI

```cmd
aws dynamodb scan --table-name SmartCampusUsers --region ap-south-1
aws dynamodb scan --table-name SmartCampusComplaints --region ap-south-1
aws dynamodb scan --table-name SmartCampusFeedback --region ap-south-1
```

Avoid sharing scan output publicly because it can contain student personal information.

## Important implementation notes

- New student, complaint, and feedback records are stored in DynamoDB.
- The existing `backend/data/store.json` is no longer used. Old local JSON demo records are not automatically imported into DynamoDB.
- Amazon SNS sends email notifications when a complaint is submitted, its status changes, or feedback is submitted. Configure `SNS_TOPIC_ARN` in `backend/.env`; subscribers to that topic receive the notifications. The current topic sends each published event to every confirmed email subscriber.
- Image attachments are still saved in the backend's local `uploads` directory in this version. They are not yet stored in S3, so the server must remain running to serve them. S3 integration is a separate next step.
- The admin login is a simple project-demo credential configured in `.env`; it is not a production identity-management system.
- The current student-ID duplicate check uses a DynamoDB Scan, suitable only for a small academic demo. A production design should add a dedicated index or another uniqueness strategy.
- Provisioned DynamoDB capacity can still incur charges if the account's applicable Free Tier allowance is unavailable or exceeded. AWS Budgets sends alerts; it does not automatically stop spending. Check Billing regularly and delete unused resources after the project.



S3 attachment integration update
=================================
This project includes the S3-enabled complaint route and updated complaint form.

Before running:
1. In backend/.env (create it from .env.example if needed), retain your existing
   AWS, DynamoDB, SNS, JWT and admin settings.
2. Add or confirm:
   AWS_REGION=ap-south-1
   S3_BUCKET=smart-campus-complaints-2026-abhijeet
3. Ensure the IAM user/role used by the backend has s3:PutObject and s3:GetObject
   on arn:aws:s3:::smart-campus-complaints-2026-abhijeet/* and s3:ListBucket
   on arn:aws:s3:::smart-campus-complaints-2026-abhijeet.
4. Run from the backend directory: npm install, then npm start.

Attachments are uploaded to the private S3 bucket and the complaint's DynamoDB item
stores an attachment object containing the bucket, object key, filename, content
type and size. The app does not make the bucket public. A secure attachment
preview/download endpoint using short-lived presigned URLs can be added later.

Security and packaging:
- The supplied archive intentionally excludes backend/.env, node_modules, and
  previously uploaded local complaint images. Do not overwrite your existing
  backend/.env; keep it private and add S3_BUCKET there.
- Run npm install in backend to restore dependencies.
