import type { ShapeDetector } from "./opencv-detector.js";
import { ModalManager } from "./ui-utils.js";

export class EvaluationManager {
  private detector: ShapeDetector;
  private evaluateButton: HTMLButtonElement;
  private evaluationResultsDiv: HTMLDivElement;

  constructor(
    detector: ShapeDetector,
    evaluateButton: HTMLButtonElement,
    evaluationResultsDiv: HTMLDivElement
  ) {
    this.detector = detector;
    this.evaluateButton = evaluateButton;
    this.evaluationResultsDiv = evaluationResultsDiv;
  }

  async runSelectedEvaluation(selectedImages: string[]): Promise<void> {
    if (selectedImages.length === 0) {
      alert(
        "Please select at least one image to compare (right-click to select)"
      );
      return;
    }

    try {
      this.evaluateButton.disabled = true;
      this.evaluateButton.textContent = "Analyzing...";

      const evaluationModule = await import("./evaluation.js");
      const results = await evaluationModule.runSelectedEvaluation(
        this.detector,
        selectedImages
      );

      ModalManager.showEvaluationModal(results);

      console.log("Comparison Results:", results);
    } catch (error) {
      alert(`Error during analysis: ${error}`);
      console.error("Analysis error:", error);
    } finally {
      this.evaluateButton.disabled = false;
      this.evaluateButton.textContent = "Compare Selected Images";
    }
  }

  async runFullEvaluation(): Promise<void> {
    try {
      this.evaluateButton.disabled = true;
      this.evaluationResultsDiv.innerHTML =
        "<p>Running comprehensive analysis...</p>";

      const evaluationModule = await import("./evaluation.js");
      const results = await evaluationModule.runEvaluation(this.detector);

      evaluationModule.displayEvaluationResults(
        results,
        this.evaluationResultsDiv
      );

      console.log("Full Analysis Results:", results);
    } catch (error) {
      this.evaluationResultsDiv.innerHTML = `<p>Error during analysis: ${error}</p>`;
      console.error("Analysis error:", error);
    } finally {
      this.evaluateButton.disabled = false;
    }
  }
}
