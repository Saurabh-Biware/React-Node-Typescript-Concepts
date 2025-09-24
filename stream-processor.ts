import { createReadStream, createWriteStream, promises as fs } from 'fs';
import { Transform, pipeline } from 'stream';
import { promisify } from 'util';
import * as path from 'path';
import * as crypto from 'crypto';
import { createGzip } from 'zlib';

const pipelineAsync = promisify(pipeline);

// High-performance file processing using streams
export class StreamFileProcessor {
  
  // Generate file hash using streams
  async generateHash(inputPath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = createReadStream(inputPath);
      
      stream.on('data', (chunk) => hash.update(chunk));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }

  // Compress file using gzip stream
  async compressFile(inputPath: string, outputPath: string): Promise<void> {
    const input = createReadStream(inputPath);
    const output = createWriteStream(outputPath);
    const gzip = createGzip({ level: 6 });

    await pipelineAsync(input, gzip, output);
  }

  // Analyze file content using transform streams
  async analyzeFile(inputPath: string): Promise<{ lines: number; words: number; chars: number; size: number }> {
    let lines = 0;
    let words = 0;
    let chars = 0;

    const analyzeTransform = new Transform({
      transform(chunk, encoding, callback) {
        const text = chunk.toString();
        chars += text.length;
        lines += (text.match(/\n/g) || []).length;
        words += text.split(/\s+/).filter((word: string) => word.length > 0).length;
        callback(null, chunk);
      }
    });

    const input = createReadStream(inputPath);
    
    await pipelineAsync(input, analyzeTransform, createWriteStream('/dev/null'));
    
    const stats = await fs.stat(inputPath);
    return { lines, words, chars, size: stats.size };
  }

  // Process multiple files concurrently
  async processBatch(files: string[]): Promise<Array<{
    file: string;
    hash: string;
    analysis: { lines: number; words: number; chars: number; size: number };
    compressed: string;
  }>> {
    const results = await Promise.all(
      files.map(async (file) => {
        const [hash, analysis] = await Promise.all([
          this.generateHash(file),
          this.analyzeFile(file)
        ]);

        const compressedPath = file + '.gz';
        await this.compressFile(file, compressedPath);

        return {
          file: path.basename(file),
          hash,
          analysis,
          compressed: path.basename(compressedPath)
        };
      })
    );

    return results;
  }

  // Upload results to JSONPlaceholder API
  async uploadResults(results: any[]): Promise<any[]> {
    const uploads = results.map(async (result) => {
      try {
        const response = await fetch('https://jsonplaceholder.typicode.com/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: `File Analysis: ${result.file}`,
            body: JSON.stringify(result, null, 2),
            userId: 1
          })
        });
        
        const uploaded = await response.json();
        console.log(`📤 Uploaded ${result.file} analysis, Post ID: ${uploaded.id}`);
        return uploaded;
      } catch (error) {
        console.error(`❌ Upload failed for ${result.file}:`, error);
        return null;
      }
    });

    return Promise.all(uploads);
  }

  // Stream-based file transformation
  async transformFile(inputPath: string, outputPath: string, transformer: (chunk: string) => string): Promise<void> {
    const transformStream = new Transform({
      transform(chunk, encoding, callback) {
        try {
          const transformed = transformer(chunk.toString());
          callback(null, transformed);
        } catch (error) {
          callback(error instanceof Error ? error : new Error(String(error)));
        }
      }
    });

    const input = createReadStream(inputPath);
    const output = createWriteStream(outputPath);

    await pipelineAsync(input, transformStream, output);
  }
}