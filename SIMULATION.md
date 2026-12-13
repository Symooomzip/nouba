# Simulated results
Seed 20261213. Across 2,100 simulated days and 69,527 served visits the midpoint mean absolute error was **11.08 minutes**. The baseline (people ahead × usual minutes / desks) scored **14.49 minutes**. Actual waits landed inside the rounded range **53.95%** of the time, below the nominal 60%.
 
Each synthetic day starts cold with 1–3 desks, 36 arrivals, a quiet morning, a rush and a slower finish. Service pace varies by day. About 7% of services run long and 8% of customers miss their turn. Only completed observations are available at prediction time. The model does not anticipate no-shows or automatically detect rush periods. No real customer results are included. Run npm run simulate to reproduce.
