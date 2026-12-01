awk '/const rect = container.getBoundingClientRect();/ { if (!seen) { seen=1; print; next } } { print }' src/components/Stage.tsx > temp.tsx && mv temp.tsx src/components/Stage.tsx
