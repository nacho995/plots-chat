"""Step 4: turn a list of measurements into a plot.

Matplotlib on its own, before we wire it into Claude. Here we just prove we can
draw a mixing run and save it as a PNG.

Run it with:  uv run mixing_assistant/step4_plot.py
"""

from pathlib import Path

import matplotlib

matplotlib.use("Agg")  # draw to a file not a GUI window

import matplotlib.pyplot as plt


def plot_measurements(values: list[float], run_id: int, out_dir: str = "plots") -> str:
    """Draw the readings of one mixing run and save them as a PNG.

    Returns the path to the saved image.
    """

    Path(out_dir).mkdir(exist_ok=True)
    out_path = f"{out_dir}/run_{run_id}.png"

    # x-axis = the order of each reading (1,2,3, ...); y-axis = the value
    sample_index = list(range(1, len(values) + 1))

    plt.figure()
    plt.plot(sample_index, values, marker="o")
    plt.title(f"Mixing run {run_id}")
    plt.xlabel("Measurement #")
    plt.ylabel("Reading")
    plt.grid(True)
    plt.savefig(out_path)
    plt.close()  # free the figure from memory

    return out_path


def main() -> None:
    readings = [0.8, 1.2, 0.95, 1.1, 0.7]
    path = plot_measurements(readings, run_id=7)
    print(f"Saved plot to: {path}")


if __name__ == "__main__":
    main()
