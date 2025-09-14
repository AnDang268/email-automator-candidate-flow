export default function handler(req, res) {
  res.status(200).json({
    message: 'Production API is working!',
    timestamp: new Date().toISOString(),
    version: 'v2024-production-fix'
  });
}