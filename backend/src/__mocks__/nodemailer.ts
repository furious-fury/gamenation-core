const nodemailer = {
  createTransport: jest.fn().mockReturnThis(),
  sendMail: jest.fn().mockImplementation((mailOptions, callback) => {
    // Simulate successful email sending
    if (typeof callback === 'function') {
      callback(null, { messageId: 'test-message-id' });
    }
    return Promise.resolve({ messageId: 'test-message-id' });
  }),
};

export default nodemailer;
