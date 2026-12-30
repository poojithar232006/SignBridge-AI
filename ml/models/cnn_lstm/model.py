import tensorflow as tf
from tensorflow.keras import layers, models, regularizers
from ml.feature_extraction.schema import FEATURES_PER_FRAME, SEQUENCE_FRAME_COUNT


def build_cnn_lstm_model(
    num_classes: int,
    sequence_length: int = SEQUENCE_FRAME_COUNT,
    num_features: int = FEATURES_PER_FRAME,
    learning_rate: float = 1e-3,
) -> tf.keras.Model:
    """
    Comparison Model 1: 1D-CNN + LSTM architecture capturing local spatial-temporal
    patterns before recurrent sequence modeling.
    """
    inputs = layers.Input(shape=(sequence_length, num_features), name="landmark_sequence")
    x = layers.Conv1D(
        128,
        kernel_size=3,
        padding="same",
        activation="relu",
        kernel_regularizer=regularizers.l2(1e-4),
    )(inputs)
    x = layers.BatchNormalization()(x)
    x = layers.MaxPooling1D(pool_size=2)(x)
    x = layers.Dropout(0.25)(x)

    x = layers.Conv1D(
        128,
        kernel_size=3,
        padding="same",
        activation="relu",
        kernel_regularizer=regularizers.l2(1e-4),
    )(x)
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.25)(x)

    x = layers.LSTM(96, return_sequences=False, kernel_regularizer=regularizers.l2(1e-4))(x)
    x = layers.Dropout(0.35)(x)

    x = layers.Dense(64, activation="relu")(x)
    outputs = layers.Dense(num_classes, activation="softmax", name="isl_class")(x)

    model = models.Model(inputs=inputs, outputs=outputs, name="SignBridge_CNN_LSTM")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=learning_rate),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    return model
