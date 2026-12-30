import tensorflow as tf
from tensorflow.keras import layers, models, regularizers
from ml.feature_extraction.schema import FEATURES_PER_FRAME, SEQUENCE_FRAME_COUNT


def build_bilstm_model(
    num_classes: int,
    sequence_length: int = SEQUENCE_FRAME_COUNT,
    num_features: int = FEATURES_PER_FRAME,
    learning_rate: float = 1e-3,
) -> tf.keras.Model:
    """
    Primary Proposed Architecture: Bidirectional LSTM over 30-frame MediaPipe
    landmark sequences for Indian Sign Language recognition.
    """
    inputs = layers.Input(shape=(sequence_length, num_features), name="landmark_sequence")
    x = layers.Masking(mask_value=0.0)(inputs)
    x = layers.Bidirectional(
        layers.LSTM(
            128,
            return_sequences=True,
            kernel_regularizer=regularizers.l2(1e-4),
        )
    )(x)
    x = layers.LayerNormalization()(x)
    x = layers.Dropout(0.35)(x)

    x = layers.Bidirectional(
        layers.LSTM(
            64,
            return_sequences=False,
            kernel_regularizer=regularizers.l2(1e-4),
        )
    )(x)
    x = layers.LayerNormalization()(x)
    x = layers.Dropout(0.35)(x)

    x = layers.Dense(64, activation="relu", kernel_regularizer=regularizers.l2(1e-4))(x)
    x = layers.Dropout(0.25)(x)
    outputs = layers.Dense(num_classes, activation="softmax", name="isl_class")(x)

    model = models.Model(inputs=inputs, outputs=outputs, name="SignBridge_BiLSTM")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=learning_rate),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    return model
