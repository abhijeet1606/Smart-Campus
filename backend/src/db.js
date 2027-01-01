const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient } = require('@aws-sdk/lib-dynamodb');

const region = process.env.AWS_REGION || 'ap-south-1';
const client = new DynamoDBClient({ region }); // Uses the standard AWS credential provider chain (AWS CLI profile/environment/role).
const db = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true }
});

const TABLES = {
  users: process.env.USERS_TABLE || 'SmartCampusUsers',
  complaints: process.env.COMPLAINTS_TABLE || 'SmartCampusComplaints',
  feedback: process.env.FEEDBACK_TABLE || 'SmartCampusFeedback'
};
const COMPLAINTS_INDEX = process.env.COMPLAINTS_USER_INDEX || 'userId-createdAt-index';

module.exports = { db, TABLES, COMPLAINTS_INDEX };
