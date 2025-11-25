#!/bin/bash
# Script to create Pull Request for permission system enhancements

echo "Creating Pull Request..."
echo ""

gh pr create \
  --title "feat: Enhance permission system with cascading checkboxes and user-level overrides" \
  --body-file .github/PR_BODY.md \
  --base main

if [ $? -eq 0 ]; then
  echo ""
  echo "✅ Pull Request created successfully!"
else
  echo ""
  echo "❌ Failed to create PR using gh CLI."
  echo ""
  echo "Please create PR manually at:"
  echo "https://github.com/AnDang268/email-automator-candidate-flow/compare/claude/analyze-permissions-schema-013DLjvtc8J4NBGckkrARYLf"
  echo ""
  echo "Use the content from: .github/PR_BODY.md"
fi
