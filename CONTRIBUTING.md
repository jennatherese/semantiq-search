# 🤝 Contributing to SemantiQ

Thank you for considering contributing to SemantiQ! This document provides guidelines for contributing.

---

## 📋 Code of Conduct

- Be respectful and inclusive
- Welcome newcomers
- Focus on constructive feedback
- Respect differing viewpoints

---

## 🐛 Reporting Bugs

**Before submitting:**
1. Check [existing issues](https://github.com/YOUR_USERNAME/semantiq-search/issues)
2. Verify bug exists on latest version
3. Test on clean installation

**When submitting:**
- Clear title describing the issue
- Steps to reproduce
- Expected vs actual behavior
- Screenshots (if applicable)
- Environment details (OS, Node version, etc.)

---

## 💡 Suggesting Features

**Good feature requests include:**
- Clear use case / problem it solves
- Proposed solution (if you have one)
- Alternative solutions considered
- Willingness to implement (if applicable)

---

## 🔧 Development Setup

See [SETUP.md](./SETUP.md) for complete instructions.

Quick start:
```bash
git clone https://github.com/YOUR_USERNAME/semantiq-search.git
cd semantiq-search
# Install dependencies for all services
cd backend && npm install
cd ../ai-service && pip install -r requirements.txt
cd ../frontend && npm install
```

---

## 📝 Code Style

### JavaScript/React
- Use ESLint configuration provided
- Prettier for formatting
- Functional components with hooks
- Meaningful variable names

### Python
- Follow PEP 8
- Use type hints where possible
- Docstrings for functions
- Black for formatting

---

## 🧪 Testing

**Before submitting PR:**
- Test all modified features
- Ensure no console errors
- Verify on both development and production builds

Future: We'll add automated tests (Jest, Pytest)

---

## 🚀 Pull Request Process

1. **Fork the repository**
2. **Create feature branch**: `git checkout -b feature/amazing-feature`
3. **Make changes** with clear commits
4. **Test thoroughly**
5. **Update documentation** if needed
6. **Submit PR** with clear description

**PR Template:**
```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation update
- [ ] Performance improvement

## Testing
How did you test this?

## Screenshots (if applicable)
```

---

## 📚 Documentation

When adding features, update:
- README.md (if user-facing)
- API.md (if adding endpoints)
- ARCHITECTURE.md (if changing structure)
- Code comments

---

## 🙏 Thank You!

Every contribution helps make SemantiQ better!