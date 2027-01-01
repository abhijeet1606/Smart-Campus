const { SNSClient, PublishCommand } = require('@aws-sdk/client-sns');

const sns = new SNSClient({ region: process.env.AWS_REGION || 'ap-south-1' });
const topicArn = process.env.SNS_TOPIC_ARN;

/**
 * Publish a project notification. Notification failures are logged but do not
 * undo a complaint/feedback operation that has already been saved in DynamoDB.
 */
async function publishNotification(subject, message) {
  if (!topicArn) {
    console.warn('SNS_TOPIC_ARN is not configured; skipping email notification.');
    return null;
  }
  try {
    const result = await sns.send(new PublishCommand({
      TopicArn: topicArn,
      Subject: String(subject).slice(0, 100),
      Message: String(message)
    }));
    console.log('SNS notification sent:', result.MessageId);
    return result.MessageId;
  } catch (error) {
    console.error('SNS notification failed:', error.name, error.message);
    return null;
  }
}

module.exports = { publishNotification };
