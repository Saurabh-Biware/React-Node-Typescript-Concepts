import { promises as fs } from 'fs';
import { StreamFileProcessor } from './stream-processor';
import * as path from 'path';

// Create demo files
async function createDemoFiles() {
  const demoDir = './demo-files';
  
  try {
    await fs.mkdir(demoDir, { recursive: true });
  } catch (error) {
    // Directory exists
  }

  // Large text file
  const largeText = Array(5000).fill(0).map((_, i) => 
    `Line ${i + 1}: High-performance file processing with Node.js streams. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.`
  ).join('\n');
  
  await fs.writeFile(path.join(demoDir, 'large-text.txt'), largeText);

  // JSON data file
  const jsonData = {
    timestamp: new Date().toISOString(),
    data: Array(2000).fill(0).map((_, i) => ({
      id: i + 1,
      name: `Record ${i + 1}`,
      value: Math.random() * 1000,
      active: Math.random() > 0.5
    }))
  };
  
  await fs.writeFile(path.join(demoDir, 'data.json'), JSON.stringify(jsonData, null, 2));

  // CSV file
  const csvData = [
    'id,name,score,category',
    ...Array(3000).fill(0).map((_, i) => 
      `${i + 1},Item ${i + 1},${Math.floor(Math.random() * 100)},Category ${(i % 10) + 1}`
    )
  ].join('\n');
  
  await fs.writeFile(path.join(demoDir, 'data.csv'), csvData);

  return demoDir;
}

// Demo function
async function runStreamDemo() {
  console.log('=== HIGH-PERFORMANCE STREAM PROCESSING DEMO ===\n');

  const processor = new StreamFileProcessor();
  
  try {
    // Create demo files
    const demoDir = await createDemoFiles();
    console.log('📁 Demo files created\n');
    
    const files = [
      path.join(demoDir, 'large-text.txt'),
      path.join(demoDir, 'data.json'),
      path.join(demoDir, 'data.csv')
    ];

    // Show original file sizes
    console.log('📏 Original File Sizes:');
    for (const file of files) {
      const stats = await fs.stat(file);
      console.log(`${path.basename(file)}: ${(stats.size / 1024).toFixed(2)} KB`);
    }

    console.log('\n🚀 Processing files with streams...\n');

    // Process all files concurrently
    const startTime = Date.now();
    const results = await processor.processBatch(files);
    const processingTime = Date.now() - startTime;

    console.log('📊 Processing Results:');
    results.forEach((result) => {
      console.log(`\n✅ ${result.file}:`);
      console.log(`   Hash: ${result.hash.substring(0, 16)}...`);
      console.log(`   Lines: ${result.analysis.lines.toLocaleString()}`);
      console.log(`   Words: ${result.analysis.words.toLocaleString()}`);
      console.log(`   Characters: ${result.analysis.chars.toLocaleString()}`);
      console.log(`   Original: ${(result.analysis.size / 1024).toFixed(2)} KB`);
      console.log(`   Compressed: ${result.compressed}`);
    });

    console.log(`\n⚡ Total processing time: ${processingTime}ms`);

    // Show compressed file sizes
    console.log('\n📦 Compressed File Sizes:');
    for (const file of files) {
      try {
        const compressedStats = await fs.stat(file + '.gz');
        const originalStats = await fs.stat(file);
        const compression = ((1 - compressedStats.size / originalStats.size) * 100).toFixed(1);
        console.log(`${path.basename(file)}.gz: ${(compressedStats.size / 1024).toFixed(2)} KB (${compression}% reduction)`);
      } catch (error) {
        console.log(`${path.basename(file)}.gz: Not found`);
      }
    }

    // Upload results to API
    console.log('\n📤 Uploading results to API...');
    await processor.uploadResults(results);

    // Demonstrate file transformation
    console.log('\n🔄 Demonstrating file transformation...');
    const transformedPath = path.join(demoDir, 'transformed.txt');
    await processor.transformFile(
      files[0], 
      transformedPath,
      (chunk: string) => chunk.toUpperCase()
    );
    
    const transformedStats = await fs.stat(transformedPath);
    console.log(`✅ Created transformed file: ${(transformedStats.size / 1024).toFixed(2)} KB`);

  } catch (error) {
    console.error('❌ Demo failed:', error);
  }

  console.log('\n🏁 Stream processing demo completed');
}

// Run demo
if (require.main === module) {
  runStreamDemo().catch(console.error);
}

export { runStreamDemo };