package expo.modules.chordphoto

import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ChordPhotoModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ChordPhoto")

    AsyncFunction("readWords") { uri: String, promise: Promise ->
      val context = appContext.reactContext ?: throw Exceptions.AppContextLost()
      val image = InputImage.fromFilePath(context, Uri.parse(uri))
      val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
      recognizer.process(image)
        .addOnSuccessListener { result ->
          val words = result.textBlocks.flatMap { block ->
            block.lines.flatMap { line ->
              line.elements.mapNotNull { word ->
                word.boundingBox?.let { box ->
                  mapOf("text" to word.text, "left" to box.left, "right" to box.right,
                    "top" to box.top, "bottom" to box.bottom)
                }
              }
            }
          }
          promise.resolve(words)
        }
        .addOnFailureListener { error -> promise.reject("ERR_PHOTO_OCR", error.message, error) }
        .addOnCompleteListener { recognizer.close() }
    }
  }
}
