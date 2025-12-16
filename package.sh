#!/bin/bash

# LumeCloset Packaging Script
# Creates a clean distribution package

echo "🎁 Creating LumeCloset Distribution Package..."

# Create temporary directory
PACKAGE_DIR="lumecloset-package"
rm -rf $PACKAGE_DIR
mkdir -p $PACKAGE_DIR

echo "📋 Copying files..."

# Copy backend files
mkdir -p $PACKAGE_DIR/backend/uploads/models
mkdir -p $PACKAGE_DIR/backend/uploads/thumbnails
cp backend/server.py $PACKAGE_DIR/backend/
cp backend/requirements.txt $PACKAGE_DIR/backend/
cp backend/.env $PACKAGE_DIR/backend/

# Copy frontend files (excluding node_modules and build)
mkdir -p $PACKAGE_DIR/frontend
rsync -av --exclude='node_modules' --exclude='build' --exclude='.git' frontend/ $PACKAGE_DIR/frontend/

# Copy documentation
cp README.md $PACKAGE_DIR/
cp WINDOWS_SETUP_GUIDE.md $PACKAGE_DIR/
cp DEPLOYMENT_GUIDE.md $PACKAGE_DIR/
cp TECHNICAL_DOCUMENTATION.md $PACKAGE_DIR/ 2>/dev/null || echo "Technical doc not found, skipping..."

# Copy base mannequin models
cp frontend/public/models/*.glb $PACKAGE_DIR/frontend/public/models/

echo "🗜️  Creating ZIP archive..."

# Create zip file
cd $PACKAGE_DIR
zip -r ../lumecloset-v1.0.0.zip . -x "*.git*" "*.DS_Store" "*__pycache__*" "*.pyc"
cd ..

# Create tar.gz for Linux/Mac
tar -czf lumecloset-v1.0.0.tar.gz \
  --exclude='node_modules' \
  --exclude='build' \
  --exclude='__pycache__' \
  --exclude='*.pyc' \
  --exclude='.git' \
  --exclude='.DS_Store' \
  -C $PACKAGE_DIR .

echo "✅ Package created successfully!"
echo ""
echo "📦 Distribution files:"
echo "  - lumecloset-v1.0.0.zip (for Windows)"
echo "  - lumecloset-v1.0.0.tar.gz (for Linux/Mac)"
echo ""
echo "📊 Package size:"
du -h lumecloset-v1.0.0.zip
du -h lumecloset-v1.0.0.tar.gz
echo ""
echo "🎉 Ready for distribution!"

# Cleanup
rm -rf $PACKAGE_DIR
