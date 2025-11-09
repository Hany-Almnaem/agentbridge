# Contributing to AgentBridge

Thank you for your interest in contributing to AgentBridge! This document provides guidelines and instructions for contributing to the project.

---

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [How Can I Contribute?](#how-can-i-contribute)
- [Development Setup](#development-setup)
- [Coding Standards](#coding-standards)
- [Submitting Changes](#submitting-changes)
- [Reporting Bugs](#reporting-bugs)
- [Requesting Features](#requesting-features)

---

## Code of Conduct

### Our Standards

We are committed to providing a welcoming and inclusive environment. We expect all contributors to:

- Use welcoming and inclusive language
- Be respectful of differing viewpoints and experiences
- Gracefully accept constructive criticism
- Focus on what is best for the community
- Show empathy towards other community members

### Unacceptable Behavior

Examples of unacceptable behavior include:

- Harassment, discrimination, or offensive comments
- Trolling, insulting/derogatory comments, and personal attacks
- Public or private harassment
- Publishing others' private information without permission
- Other conduct which could reasonably be considered inappropriate

---

## How Can I Contribute?

### Reporting Bugs

Before submitting a bug report:

1. **Check existing issues** to avoid duplicates
2. **Gather information** about the bug:
   - Your environment (OS, Node.js version, etc.)
   - Steps to reproduce
   - Expected vs actual behavior
   - Error messages and logs
   - Screenshots if applicable

**Submit bug reports via GitHub Issues** with:
- Clear, descriptive title
- Detailed description
- Steps to reproduce
- Your environment details
- Any relevant logs or screenshots

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub Issues. When creating an enhancement suggestion:

- Use a clear and descriptive title
- Provide a detailed description of the proposed feature
- Explain why this enhancement would be useful
- Include examples of how the feature would be used
- Note any potential drawbacks or considerations

### Pull Requests

We welcome pull requests! Here's how to contribute code:

1. **Fork the repository**
2. **Create a feature branch** from `main`
3. **Make your changes** following our coding standards
4. **Write tests** for new functionality
5. **Ensure all tests pass**
6. **Update documentation** as needed
7. **Submit a pull request**

---

## Development Setup

### Prerequisites

- Node.js 18+
- npm 9+
- Git
- Solana CLI (for testing)

### Setup Steps

```bash
# Fork and clone your fork
git clone https://github.com/YOUR_USERNAME/agentbridge.git
cd agentbridge

# Add upstream remote
git remote add upstream https://github.com/Hany-Almnaem/agentbridge.git

# Install dependencies
npm install

# Create environment file
cp .env.example .env
# Edit .env with your configuration

# Build project
npm run build

# Run tests
npm test
```

### Running Locally

```bash
# Start development server
npm run dev

# Or start production server
npm run start:server
```

### Running Tests

```bash
# Run all tests
npm test

# Run specific test suites
npm run test:unit
npm run test:integration
npm run test:e2e

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm run test:coverage
```

---

## Coding Standards

### TypeScript

We use **TypeScript strict mode** with the following guidelines:

#### Type Safety
```typescript
// ✅ Good - Explicit types
function processPayment(amount: number, recipient: string): Promise<boolean> {
  // ...
}

// ❌ Bad - Using 'any'
function processPayment(amount: any, recipient: any): any {
  // ...
}
```

#### Async/Await
```typescript
// ✅ Good - Async/await with error handling
async function fetchData() {
  try {
    const result = await api.call();
    return result;
  } catch (error) {
    logger.error('Failed to fetch data', { error });
    throw error;
  }
}

// ❌ Bad - Unhandled promises
function fetchData() {
  api.call().then(result => result);
}
```

#### Error Handling
```typescript
// ✅ Good - Comprehensive error handling
try {
  await solanaClient.verifyPayment(signature);
} catch (error) {
  if (error instanceof TransactionError) {
    logger.error('Transaction failed', { error, signature });
    return { success: false, message: 'Payment verification failed' };
  }
  throw error;
}

// ❌ Bad - Swallowing errors
try {
  await solanaClient.verifyPayment(signature);
} catch (error) {
  // Silent failure
}
```

### Code Style

#### Naming Conventions
- **Variables/Functions**: camelCase (`getUserBalance`, `sessionId`)
- **Classes**: PascalCase (`SolanaClient`, `X402Gateway`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_PAYMENT_AMOUNT`, `DEFAULT_PORT`)
- **Files**: kebab-case (`solana-client.ts`, `x402-gateway.ts`)

#### Function Length
- Keep functions focused and small (< 50 lines)
- Extract complex logic into helper functions
- Use descriptive function names

#### Comments
```typescript
// ✅ Good - Explains WHY, not WHAT
// Retry transaction due to potential RPC rate limiting
await retryWithBackoff(() => connection.confirmTransaction(signature));

// ❌ Bad - States the obvious
// Call the function
await myFunction();
```

### File Organization

```
src/
├── solana/          # Blockchain interaction
├── x402/            # Payment gateway
├── mcp/             # AI agent protocol
├── proxy/           # API providers
├── trust/           # Reputation system
└── utils/           # Shared utilities
```

### Imports

```typescript
// ✅ Good - Organized imports
import { Connection, PublicKey } from '@solana/web3.js';
import { logger } from '../utils/logger';
import type { PaymentSession } from './types';

// ❌ Bad - Messy imports
import { logger } from '../utils/logger';
import type { PaymentSession } from './types';
import { Connection, PublicKey } from '@solana/web3.js';
```

---

## Submitting Changes

### Branch Naming

Use descriptive branch names:

- **Features**: `feature/add-ethereum-support`
- **Bugs**: `fix/payment-verification-error`
- **Docs**: `docs/update-api-reference`
- **Refactor**: `refactor/simplify-gateway-logic`

### Commit Messages

Follow conventional commit format:

```
type(scope): brief description

Detailed explanation if needed

Fixes #123
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `test`: Test additions or changes
- `refactor`: Code refactoring
- `style`: Formatting changes
- `chore`: Maintenance tasks

**Examples:**
```
feat(x402): add support for multiple currencies

Implemented multi-currency payment handling in the x402 gateway.
Now supports USDC, USDT, and SOL.

Closes #45
```

```
fix(solana): handle token account not found error

Added graceful handling for wallets without USDC accounts.
Returns balance of 0 instead of throwing error.

Fixes #78
```

### Pull Request Process

1. **Update documentation** if you're changing functionality
2. **Add tests** for new features
3. **Ensure all tests pass**: `npm test`
4. **Run linter**: `npm run lint`
5. **Update CHANGELOG.md** with your changes
6. **Submit PR** with:
   - Clear title describing the change
   - Description of what changed and why
   - Link to related issues
   - Screenshots for UI changes (if applicable)

### PR Review Checklist

Before requesting review, ensure:

- [ ] All tests pass (`npm test`)
- [ ] TypeScript compiles without errors (`npx tsc --noEmit`)
- [ ] Linter passes (`npm run lint`)
- [ ] Code is formatted (`npm run format`)
- [ ] Documentation is updated
- [ ] CHANGELOG.md is updated
- [ ] Commits follow conventional format
- [ ] PR description is complete

---

## Testing Guidelines

### Test Structure

```typescript
describe('SolanaClient', () => {
  let client: SolanaClient;

  beforeEach(() => {
    client = new SolanaClient(rpcUrl, network, wallet, usdcMint);
  });

  describe('verifyPayment', () => {
    it('should verify valid payment', async () => {
      const result = await client.verifyPayment(validSignature, amount);
      expect(result.success).toBe(true);
    });

    it('should reject invalid signature', async () => {
      const result = await client.verifyPayment('invalid', amount);
      expect(result.success).toBe(false);
    });
  });
});
```

### Test Coverage

- Aim for **80%+ coverage**
- All new features must have tests
- Bug fixes should include regression tests
- Test both success and failure cases

### Integration Tests

- Test against real Solana devnet
- Avoid mocking Solana interactions when possible
- Use actual transaction signatures for verification tests

---

## Documentation

### Code Documentation

```typescript
/**
 * Verifies a payment transaction on Solana blockchain
 * 
 * @param fromAddress - The payer's wallet address
 * @param expectedAmount - Expected payment amount in USDC
 * @param signature - Solana transaction signature
 * @returns Promise resolving to verification result
 * 
 * @throws {Error} If RPC connection fails
 */
async verifyPayment(
  fromAddress: string,
  expectedAmount: number,
  signature: string
): Promise<VerificationResult> {
  // Implementation
}
```

### Documentation Updates

When changing functionality:

1. Update relevant markdown files in `docs/`
2. Update API examples if endpoints changed
3. Update README.md if user-facing changes
4. Add migration guide for breaking changes

---

## Adding New Features

### API Providers

To add a new API provider:

1. Create `src/proxy/your-provider.ts`
2. Extend `BaseProvider` class
3. Implement required methods
4. Add to `APIRouter` in `src/proxy/router.ts`
5. Add tests in `tests/unit/your-provider.test.ts`
6. Update documentation

Example:
```typescript
export class WeatherProvider extends BaseProvider {
  async callAPI(params: WeatherParams): Promise<WeatherData> {
    // Implementation
  }
}
```

### MCP Tools

To add new MCP tools:

1. Define tool in `src/mcp/tools.ts`
2. Add handler in `src/mcp/server.ts`
3. Write tests
4. Update API documentation

---

## Release Process

### Version Numbers

We follow [Semantic Versioning](https://semver.org/):

- **MAJOR**: Incompatible API changes
- **MINOR**: New functionality (backwards-compatible)
- **PATCH**: Bug fixes (backwards-compatible)

### Creating a Release

1. Update version in `package.json`
2. Update CHANGELOG.md
3. Create git tag: `git tag -a v1.2.3 -m "Release 1.2.3"`
4. Push tag: `git push origin v1.2.3`
5. Create GitHub release with changelog

---

## Getting Help

### Resources

- **Documentation**: [docs/](docs/)
- **API Reference**: [docs/API_REFERENCE.md](docs/API_REFERENCE.md)
- **Architecture**: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

### Communication

- **GitHub Issues**: Bug reports and feature requests
- **GitHub Discussions**: Questions and general discussion
- **Pull Requests**: Code contributions

### Questions?

If you have questions:

1. Check existing documentation
2. Search GitHub Issues
3. Ask in GitHub Discussions
4. Open a new issue if needed

---

## Recognition

Contributors will be:

- Listed in CHANGELOG.md for their contributions
- Acknowledged in release notes
- Added to contributors list (if significant contributions)

---

## License

By contributing to AgentBridge, you agree that your contributions will be licensed under the MIT License.

---

**Thank you for contributing to AgentBridge!** 🚀

Your contributions help build the infrastructure for the AI economy.

